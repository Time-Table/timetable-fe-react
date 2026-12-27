import { useRef, useState } from "react";
import styled from "@emotion/styled";
import { BPage } from "../timetable/b/TableB.styles";
import { CellPopup, ViewGrid } from "../timetable/b/BGrid";
import BIcon from "../timetable/b/BIcon";
import { calWeeks, commonBlocksOf, fmtDay, fmtRange, infoOf, maxOf, shortDay, spanOf, timesOf } from "../timetable/b/bModel";

/**
 * 공강 글 속에서 눌러 보는 예시. 실제 표 화면(B)의 격자·명단 창·계산을 그대로 쓴다.
 * 이름과 수업은 지어낸 것이고 서버와 주고받지 않는다.
 */
const TABLE = {
  dates: ["2027-03-08", "2027-03-09", "2027-03-10", "2027-03-11", "2027-03-12"],
  startHour: "09:00",
  endHour: "18:00",
};

/** 사람마다 월~금 비는 시간. "12-13"은 12시부터 13시까지, 10.5는 10시 30분이다. */
const FREE = {
  지현: ["12-13 15-18", "9-10.5 12-15", "10.5-18", "9-13 16-18", "9-18"],
  민준: ["9-10.5 12-18", "12-13 14.5-18", "9-13 16-18", "10.5-15", "9-10 13-18"],
  서연: ["9-13 16-18", "9-10.5 13-18", "12-15 16.5-18", "9-10.5 12-18", "12-18"],
  도윤: ["10.5-15", "9-13 16-18", "9-10.5 12-13 15-18", "12-18", "9-13 15-18"],
};

const TIMES = timesOf(TABLE);
const NAMES = Object.keys(FREE);
const USERS = NAMES.map((name) => ({
  name,
  availableTimes: FREE[name].flatMap((day, i) =>
    day.split(" ").flatMap((range) => {
      const [from, to] = range.split("-").map((hour) => (Number(hour) - 9) * 2);
      return TIMES.slice(from, to).map((time) => `${TABLE.dates[i]}-${time}`);
    }),
  ),
}));
const LOCKED = new Set();
const INFO = infoOf(USERS, TABLE);
const MAX = maxOf(INFO);
const [WEEK] = calWeeks(TABLE.dates);

/** 고른 사람(없으면 모두)이 함께 비는 시간. 긴 순. */
export const freeBlocksOf = (picks) =>
  commonBlocksOf(picks.length ? picks : NAMES, { dates: TABLE.dates, times: TIMES, locked: LOCKED, info: INFO });

export default function FreePeriodExample() {
  const [picks, setPicks] = useState([]);
  const [cell, setCell] = useState(null);
  const gridRef = useRef(null);

  const choose = (next) => {
    setCell(null);
    setPicks(next);
  };
  const toggle = (name) => choose(picks.includes(name) ? picks.filter((n) => n !== name) : [...picks, name]);

  const blocks = freeBlocksOf(picks);
  const who = picks.length === 0 ? "네 명" : picks.join("·");

  return (
    <Frame role="group" aria-label="눌러 보는 공강 예시">
      <div className="tb-chips" role="group" aria-label="이름을 고르면 그 사람들끼리 비는 시간이 보여요">
        <button className="tb-chip" type="button" aria-pressed={picks.length === 0} onClick={() => choose([])}>
          <BIcon name="users" size={15} />
          {`전체 ${NAMES.length}`}
        </button>
        {NAMES.map((name) => (
          <button key={name} className="tb-chip" type="button" aria-pressed={picks.includes(name)} onClick={() => toggle(name)}>
            <BIcon name={picks.includes(name) ? "check" : "user"} size={15} />
            {name}
          </button>
        ))}
      </div>
      <p className="tb-common" role="status">
        <span className="tb-common-who">
          <BIcon name="users" size={15} />
          {`${who} 모두`}
        </span>
        <span className="tb-common-best" title={`${fmtDay(blocks[0].date)} ${fmtRange(blocks[0])}`}>
          {`${shortDay(blocks[0].date)} ${spanOf(blocks[0])}`}
          {blocks.length > 1 && <small>{`외 ${blocks.length - 1}곳`}</small>}
        </span>
      </p>
      <ViewGrid
        ref={gridRef}
        week={WEEK}
        times={TIMES}
        locked={LOCKED}
        info={INFO}
        max={MAX}
        picks={picks}
        popKey={cell}
        onCell={(key) => setCell(cell === key ? null : key)}
      />
      {cell && <CellPopup cellKey={cell} gridRef={gridRef} info={INFO} names={NAMES} max={MAX} onClose={() => setCell(null)} />}
    </Frame>
  );
}

/* 표 화면은 화면 전체를 채우지만 글 속에서는 한 칸짜리 카드로 둔다. */
const Frame = styled(BPage)`
  gap: 12px;
  max-width: 480px;
  margin: 0 auto 24px;
  background: none;

  p { margin: 0; }
  .tb-common-best { cursor: default; }
  /* 표 화면은 이름이 많아 옆으로 밀지만 여기는 다섯 개뿐이라 모두 보인다. */
  .tb-chips { flex-wrap: wrap; overflow: visible; }
`;
