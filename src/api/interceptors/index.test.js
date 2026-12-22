import Swal from "sweetalert2";
import { instance } from "./index";

jest.mock("sweetalert2", () => ({ fire: jest.fn() }));
// jest는 axios의 기본 파일(ES 모듈)을 읽지 못한다. 같은 내용의 CommonJS 판을 쓴다.
jest.mock("axios", () => jest.requireActual("axios/dist/browser/axios.cjs"));

/** 서버가 준 답을 흉내 내 실패로 끝나게 한다(실제 요청은 나가지 않는다). */
const failWith = (status, data, config = {}) =>
  instance.get("/api/any", { ...config, adapter: (c) => Promise.reject({ response: { status, data }, config: c }) }).catch((error) => error);

describe("요청이 너무 많다는 안내(429)", () => {
  afterEach(() => Swal.fire.mockClear());

  test("우리 서버가 준 한국어 안내는 그대로 보여 준다", async () => {
    await failWith(429, "문의는 10분에 3건까지 보낼 수 있습니다. 잠시 후 다시 시도해 주세요.");
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ text: "문의는 10분에 3건까지 보낼 수 있습니다. 잠시 후 다시 시도해 주세요." }));
  });

  test.each([
    ["Cloudflare가 준 영어 글자", "error code: 1015"],
    ["HTML 화면", "<html><title>요청 제한</title></html>"],
    ["빈 본문", ""],
    ["글자가 아닌 본문", { message: "too many" }],
  ])("%s: 보여 주지 않고 기본 안내로 바꾼다", async (_name, body) => {
    await failWith(429, body);
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ text: "잠시 후 다시 시도해주세요." }));
  });

  test("조용한 요청과 다른 오류에는 창을 띄우지 않는다", async () => {
    await failWith(429, "error code: 1015", { silent: true });
    await failWith(503, "error code: 1015");
    expect(Swal.fire).not.toHaveBeenCalled();
  });
});
