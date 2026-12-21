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

def unlock(p,code=None):
    if code:
        box=p.locator('.wordmark').bounding_box()
        sessions[-1].send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+11,'y':box['y']+12}]})
        p.wait_for_timeout(2120)
        sessions[-1].send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        p.locator('.wordmark').click(delay=2100)
    p.locator('dialog').wait_for()
    if os.environ.get('GUANYI_CAPTURE') and not code:
        p.screenshot(path=os.environ['GUANYI_CAPTURE'])
    if code:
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
    unlock(owner,input().strip())
    click(owner,'退出登录')
    assert status(owner,'me')==401
    unlock(owner)
    click(owner,'成员管理')
    owner.get_by_placeholder('称呼，仅用于识别成员').fill('测试成员')
    click(owner,'生成一次性邀请码')
    invite=owner.locator('dialog code').inner_text()
    member=visitor(320)
    unlock(member,invite)
    assert status(member,'admin/users')==403
    click(member,'关闭工作台')
    member.locator('.gy-consult').click()
    click(member,'同意并生成解读')
    member.get_by_text('示例解读。',exact=True).wait_for()
    member.get_by_label('问题',exact=True).fill('请说明依据')
    click(member,'发送追问')
    member.get_by_text('示例解读。',exact=True).nth(1).wait_for()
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
    assert '请说明依据' not in guest.locator('body').inner_text()
    assert '仅自己可见的档案' not in guest.locator('body').inner_text()
    owner.on('dialog', lambda box:box.accept())
    click(owner,'停用')
    owner.get_by_text('测试成员 · 已停用').wait_for()
    assert status(member,'me')==401
    guest.reload()
    guest.get_by_text('无法打开这份解读',exact=False).wait_for()
    assert not errors,errors
    print('PASS invite, WebAuthn, login, logout, private reading, follow-up, sharing, disable')
    browser.close()
