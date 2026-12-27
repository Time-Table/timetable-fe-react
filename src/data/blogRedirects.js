/**
 * 옛 블로그 주소 → 지금 주소. 운영은 public/_redirects가 301로 먼저 보내고, 화면은 이 표로 같은 곳에 보낸다.
 * 둘이 어긋나면 blogRedirects.test.js가 잡는다. 검색에 올라간 주소라 지우지 않는다.
 *
 * - 숫자 주소(/blog/1)는 예전 글 주소다.
 * - 2026-12-27 22편을 6편으로 합쳤다. 없앤 글은 내용이 가장 가까운 글로, 가까운 글이 없으면 목록으로 보낸다.
 * - 옛 주소를 거쳐 가지 않게 늘 마지막 주소를 바로 적는다.
 */
const MOVED = {
  "/blog/meeting-scheduler-app-vs-web": [
    "19", "20", "21", "22",
    "when2meet-korean-alternative",
    "kakaotalk-vote-alternative-schedule-poll",
    "how-to-choose-meeting-scheduler-site",
    "business-email-time-saving",
  ],
  "/blog/friends-gathering-scheduling-tips": [
    "3", "5", "6", "9", "13", "16", "17", "18",
    "family-gathering-date-scheduling",
    "team-dinner-date-scheduling",
    "club-meeting-date-scheduling",
    "team-schedule-coordination-5-people",
    "large-event-schedule-checklist",
    "remote-meeting-time-scheduling",
    "family-trip-itinerary-planning",
    "stop-procrastination-time-management",
    "burnout-prevention-rest-time",
    "sleep-deprivation-and-creativity",
    "why-schedule-exercise",
    "weekend-active-rest-planning",
  ],
  "/blog/schedule-coordination-spreadsheet-vs-tool": [
    "14", "15",
    "notion-team-dashboard-schedule",
    "miracle-morning-chronotype",
  ],
  "/blog/group-project-schedule-coordination": [
    "1", "8",
    "meeting-agenda-and-time-limits",
  ],
  "/blog/university-free-period-timetable": ["7"],
  "/blog/study-group-time-scheduling": [
    "10", "12",
    "spaced-repetition-2-2-2-method",
    "evening-self-development-schedule",
  ],
  "/blog": [
    "2", "4", "11",
    "weekly-work-schedule-guide",
    "leader-time-management-philosophy",
    "remote-work-energy-management",
  ],
};

export const BLOG_REDIRECTS = new Map(Object.entries(MOVED).flatMap(([to, olds]) => olds.map((old) => [old, to])));
