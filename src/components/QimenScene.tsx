import {
  BriefcaseBusiness,
  Building2,
  Receipt,
  Handshake,
  House,
  MessagesSquare,
  BookOpen,
  ShoppingBag,
  Plane,
  Wrench,
} from "lucide";
import { icon } from "../ui";
const scenes = {
  job: [icon(BriefcaseBusiness), "面试、录用、入职"],
  work: [icon(Building2), "晋升、调薪"],
  payment: [icon(Receipt), "审批、结清"],
  business: [icon(Handshake), "签约、验收"],
  rent: [icon(House), "签约、退押金"],
  relation: [icon(MessagesSquare), "约谈、落实约定"],
  study: [icon(BookOpen), "报名、等成绩"],
  shopping: [icon(ShoppingBag), "退货、退款"],
  travel: [icon(Plane), "候补、抵达"],
  life: [icon(Wrench), "预约、维修"],
} as const;
export default function QimenScene(props: { id: string; label: string }) {
  const [Mark, hint] = scenes[props.id as keyof typeof scenes];
  return (
    <>
      <Mark size={21} strokeWidth={1.35} />
      <span>
        {props.label}
        <small>{hint}</small>
      </span>
    </>
  );
}
