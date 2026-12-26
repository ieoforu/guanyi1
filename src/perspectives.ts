// Editorial prompts for reading alongside a real question. No chart or
// hexagram is inferred from the prompt, or from anything the user writes.
export const perspectives = {
  job: {
    name: "求职",
    topic: "career",
    hex: 20,
    reflect: "我想换的，究竟是岗位还是工作方式？",
    practice:
      "观我生，进退。把已经确认的待遇和还没落笔的承诺分开写。如果晚一个月入职，手里的积蓄够用吗？",
  },
  work: {
    name: "职场",
    topic: "career",
    hex: 46,
    reflect: "工作里，我想争取更多决定权，还是更深的专业积累？",
    practice:
      "读升卦，想想积小成大的过程。把期待的变化拆成一件这周就能做、完成后能得到反馈的小事。",
  },
  payment: {
    name: "回款",
    topic: "money",
    hex: 60,
    reflect: "在合作里，我通常怎样约定预付比例和交付界限？",
    practice:
      "节卦谈分寸。列清已经到账的金额、仍在等的款项，以及自己能接受的最晚结算日。",
  },
  business: {
    name: "合作",
    topic: "business",
    hex: 13,
    reflect: "我愿意把哪些决定交给伙伴，哪些责任需要自己承担？",
    practice:
      "同人卦让人想到如何求同。试着各自写下验收条件，再交换看一遍，哪句话的理解还不一样？",
  },
  rent: {
    name: "租房",
    topic: "home",
    hex: 56,
    reflect: "退租时，谁负责交接，谁负责结算？有哪些费用还没有核对？",
    practice:
      "读旅卦，想一想暂居他处时的分寸。把入住与退租两次交接记录摆在一起，核对物品、费用和日期。",
  },
  relation: {
    name: "感情沟通",
    topic: "relationship",
    hex: 31,
    reflect: "在亲密关系里，我习惯先解释，还是先听对方说完？",
    practice:
      "咸卦谈感应。把对方实际说过的话和自己的猜测分开，再留一个可以让对方自由回答的问题。",
  },
  study: {
    name: "学业",
    topic: "study",
    hex: 4,
    reflect: "什么样的学习环境，最能让我把疑问说出来？",
    practice:
      "读蒙卦，从一个具体疑问开始。找出最近一次错题的第一处偏差，试着向老师或同伴复述。",
  },
  shopping: {
    name: "消费售后",
    topic: "money",
    hex: 38,
    reflect: "购买一样东西时，我最容易忽略哪一项长期成本？",
    practice:
      "睽卦说到差异。把双方对售后规则的理解逐句对照，圈出真正有分歧的一条，再去核对原文。",
  },
  travel: {
    name: "出行",
    topic: "move",
    hex: 5,
    reflect: "行程有变时，怎样的准备最能让我安心？",
    practice:
      "需卦谈等待。先定下最迟出发时间，再检查手里有哪些可以改签或取消的安排。",
  },
  life: {
    name: "生活服务",
    topic: "self",
    hex: 18,
    reflect: "遇到反复出现的小麻烦，我会先处理眼前的事，还是追问原因？",
    practice:
      "读蛊卦，想想积久的问题如何整治。把这次处理的范围、费用与保修期限逐条问清。",
  },
} as const;

export type Subject = keyof typeof perspectives;
export function isSubject(key: unknown): key is Subject {
  return typeof key === "string" && Object.hasOwn(perspectives, key);
}
export const examples = {
  job: { topicId: "job", stepId: "offer", evidence: "verbal" },
  rent: { topicId: "rent", stepId: "deposit", evidence: "pending" },
  business: { topicId: "business", stepId: "contract", evidence: "verbal" },
} as const;
export type Example = keyof typeof examples;
export type Viewpoint = "qimen" | "ziwei" | "library";
export interface Visit {
  subject?: Subject;
  question?: string;
  caseKey?: string;
  ziTopic?: string;
  practice?: {
    topicId: Subject;
    stepId: string;
    evidence: "unknown" | "pending" | "verbal" | "written";
  };
  recordId?: string;
  historySaved?: number;
  example?: Example;
  archive?: boolean;
  workspace?: boolean;
}

// A revised question can keep the current lens, never a sealed chart or
// assumptions that belong to the example the reader just edited.
export function reviseQuestion(previous: Visit, question: string): Visit {
  if (previous.question === question) return previous;
  const { subject, ziTopic, historySaved, workspace } = previous;
  return { subject, ziTopic, historySaved, workspace, question };
}

export function qimenVisit(
  previous: Visit,
  subject: Subject,
  recordId: string,
  question: string,
  practice: Visit["practice"],
): Visit {
  const entry =
    previous.practice ??
    (previous.example ? examples[previous.example] : undefined);
  const same =
    previous.subject === subject &&
    entry?.stepId === practice?.stepId &&
    previous.question === question;
  return { ...(same ? previous : {}), subject, recordId, question, practice };
}
