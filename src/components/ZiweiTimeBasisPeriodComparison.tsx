import ZiweiPeriodComparisonControls from "./ZiweiPeriodComparisonControls.tsx";
export default function ZiweiTimeBasisPeriodComparison(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <ZiweiPeriodComparisonControls
        packet={props.packet}
        interpretation={props.interpretation}
        topicId={props.topicId}
        date={props.date}
        timeIndex={props.timeIndex}
        mode="time-basis"
      />
    </>
  );
}
