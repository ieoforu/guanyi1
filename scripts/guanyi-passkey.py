"""Run via TestBrowser against temporary data. No real keys or DeepSeek requests."""
import os
from playwright.sync_api import sync_playwright

origin = 'http://localhost:5173'
errors = []
sessions = []

def visitor(width):
    context = browser.new_context(viewport={'width':width,'height':844},
                                  has_touch=True,reduced_motion='reduce')
    p = context.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    session = context.new_cdp_session(p)
    sessions.append(session)
    session.send('WebAuthn.enable')
    session.send('WebAuthn.addVirtualAuthenticator',{'options':{
        'protocol':'ctap2','transport':'internal','hasResidentKey':True,
        'hasUserVerification':True,'isUserVerified':True,
        'automaticPresenceSimulation':True}})
    p.goto(origin+'/#/ziwei')
    p.locator('.zr-reading h3').first.wait_for()
    assert not p.locator('.gy-consult').count()
    return p

def click(p,name):
    p.get_by_role('button',name=name,exact=True).click()

def unlock(p,code=None,direct=False,invite_page=None):
    if direct:
        p.goto(origin+'/#/desk')
    elif code:
        box=p.locator('.wordmark').bounding_box()
        sessions[-1].send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+11,'y':box['y']+12}]})
        p.wait_for_timeout(200)
        sessions[-1].send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':box['x']+25,'y':box['y']+12}]})
        p.wait_for_timeout(1920)
        sessions[-1].send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        p.locator('.wordmark').click(delay=2100)
    p.locator('dialog').wait_for()
    if os.environ.get('GUANYI_CAPTURE') and not code:
        p.screenshot(path=os.environ['GUANYI_CAPTURE'])
    if code:
        if invite_page:
            # The hold still opens login. A separate invitation URL goes straight to registration.
            p.get_by_role('button',name='首次使用 · 输入邀请码').wait_for()
            p.goto(invite_page)
            p.get_by_label('一次性邀请码').wait_for()
            assert p.url == invite_page
            p.reload()
            p.get_by_label('一次性邀请码').wait_for()
            assert p.url == invite_page
        else:
            click(p,'首次使用 · 输入邀请码')
        p.get_by_label('一次性邀请码').fill(code)
        click(p,'创建通行密钥')
    else:
        click(p,'使用通行密钥')
    p.locator('dialog h2').filter(has_text='私人工作台').wait_for()
    assert p.url.endswith('#/ziwei')
    assert p.evaluate('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth')
    assert 'guanyi-dev-sid' not in p.evaluate('document.cookie')

def status(p,path):
    return p.evaluate('async url => (await fetch("/api/"+url)).status',path)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--disable-webgl'])
    owner=visitor(390)
    assert status(owner,'me')==401
    unlock(owner,input().strip(),direct=True)
    click(owner,'退出登录')
    assert status(owner,'me')==401
    unlock(owner)
    owner.goto(origin+'/?entry=returning#/desk')
    owner.locator('dialog h2').filter(has_text='私人工作台').wait_for()
    assert owner.url.endswith('#/ziwei')
    click(owner,'成员管理')
    owner.get_by_placeholder('称呼，仅用于识别成员').fill('测试成员')
    click(owner,'生成一次性邀请码')
    invite=owner.locator('dialog code').inner_text()
    invite_page=origin+'/invite.html'
    owner.get_by_text(invite_page,exact=True).wait_for()
    member=visitor(320)
    unlock(member,invite,invite_page=invite_page)
    member.goto(invite_page)
    member.locator('dialog h2').filter(has_text='私人工作台').wait_for()
    assert member.url == origin+'/#/ziwei'
    assert status(member,'admin/users')==403
    click(member,'关闭工作台')
    member.locator('.zr-liang > summary').click()
    fx=member.locator('.fx-reader')
    fx.locator('select').first.select_option(label='房产与居住')
    fx.locator('select').last.select_option(label='自由职业')
    fx.get_by_text('另看置产资金',exact=False).click()
    assert '家庭支持' in fx.inner_text() and '验收' in fx.inner_text()
    assert member.evaluate('document.documentElement.scrollWidth<=innerWidth')
    member.locator('.zr-liang > summary').click()
    # The same question in two different palaces must not reopen the first archive.
    question='这个宫最需要注意什么？'
    for name in ['夫妻宫','官禄宫']:
        member.locator('.zp-palace').filter(has_text=name[:-1]).first.click()
        member.locator('.gy-consult').click()
        member.locator('dialog summary').click()
        school=member.locator('.gy-choices select').first
        school.select_option(label='中州参考')
        assert '梁氏飞星参考' not in member.locator('dialog details .gy-text').inner_text()
        school.select_option(label='梁氏飞星参考')
        assert '梁氏飞星参考｜全盘' in member.locator('dialog details .gy-text').inner_text()
        school.select_option(label='观易综合')
        preview=member.locator('dialog details .gy-text').inner_text()
        assert preview.startswith('十二宫 · 本命单宫\n解读中心 '+name+'（')
        assert member.evaluate('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth')
        for button, word in [('看岗位职责','决策权'),('看薪酬兑现','加薪')]:
            click(member,button)
            assert word in member.get_by_label('问题',exact=True).input_value()
        member.get_by_label('问题',exact=True).fill(question)
        with member.expect_request(lambda r: r.url.endswith('/api/readings') and r.method=='POST') as posted:
            click(member,'同意并生成解读')
        assert posted.value.post_data_json['facts']==preview
        member.get_by_text('示例解读。',exact=True).wait_for()
        assert member.locator('dialog h3').inner_text()=='本命 · '+name
        if name=='夫妻宫':
            click(member,'关闭工作台')
    assert member.evaluate('async()=> (await (await fetch("/api/readings")).json()).length')==2
    click(member,'看薪酬兑现')
    click(member,'发送追问')
    member.locator('dialog .gy-text').filter(has_text='飞星参考（张世贤教学表，本命宫干）').filter(has_text='示例解读。').wait_for()
    rid=member.evaluate('async()=> (await (await fetch("/api/readings")).json())[0].id')
    assert status(owner,'readings/'+rid)==404
    click(member,'修改档案名称')
    member.get_by_label('档案名称 · 仅自己可见').fill('仅自己可见的档案')
    click(member,'保存名称')
    member.get_by_text('仅自己可见的档案', exact=True).wait_for()
    click(member,'分享最近一条解读')
    member.get_by_label('分享正文').fill('仅供测试的摘录')
    click(member,'确认文字并生成链接')
    link=member.locator('dialog code').inner_text()
    guest=browser.new_page()
    guest.goto(link)
    guest.get_by_text('仅供测试的摘录',exact=True).wait_for()
    assert '加薪能否兑现' not in guest.locator('body').inner_text()
    assert '仅自己可见的档案' not in guest.locator('body').inner_text()
    click(member,'关闭工作台')
    member.locator('.zr-tabs').get_by_role('button',name='流年',exact=True).click()
    member.get_by_label('流年查询日期').fill('2027-07-01')
    member.locator('.zr-liang > summary').click()
    fx.get_by_text('本命、大限与流年',exact=False).click()
    fx.get_by_text('流时命宫',exact=False).wait_for()
    assert '流年官禄' in fx.inner_text()
    assert member.evaluate('document.documentElement.scrollWidth<=innerWidth')
    member.locator('.zr-liang > summary').click()
    member.locator('.gy-consult').click()
    member.locator('dialog summary').click()
    annual=member.locator('dialog details .gy-text').inner_text()
    assert '公历查询年 2027 · 所选流年 丁未' in annual
    assert '太阴（丑） 生年化科 → 大限化科 → 流年化禄' in annual
    assert '1990-06-15' not in annual
    click(member,'同意并生成解读')
    member.get_by_text('示例解读。',exact=True).wait_for()
    assert member.locator('dialog h3').inner_text()=='2027 年流年 · 丁未'
    click(member,'关闭工作台')
    member.locator('.gy-consult').click()
    school.select_option(label='梁氏飞星参考')
    member.locator('.gy-choices select').nth(1).select_option(label='房产与居住')
    click(member,'同意并生成解读')
    member.locator('dialog article .gy-text').filter(has_text='观易选宫 · 房产与居住').filter(has_text='示例解读。').wait_for()
    owner.on('dialog', lambda box:box.accept())
    click(owner,'停用')
    owner.get_by_text('测试成员 · 已停用').wait_for()
    assert status(member,'me')==401
    guest.reload()
    guest.get_by_text('无法打开这份解读',exact=False).wait_for()
    assert not errors,errors
    print('PASS invite, WebAuthn, login, logout, palace focus, follow-up, annual reading, sharing, disable')
    browser.close()
