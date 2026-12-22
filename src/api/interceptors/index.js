import axios from "axios";
import Swal from "sweetalert2";
import theme from "../../theme";
import { getAdminToken } from "../../utils/admin";

const instance = axios.create({
  baseURL: process.env.REACT_APP_SERVER_URL,
});

const TOO_MANY = "잠시 후 다시 시도해주세요.";
/** 429의 본문. 우리 서버는 한국어 안내를 주지만, 도메인 앞단(Cloudflare)이 막으면 "error code: 1015"나 HTML이 온다. */
const tooManyText = (body) => (typeof body === "string" && /[가-힣]/.test(body) && !body.includes("<") ? body : TOO_MANY);

instance.interceptors.request.use(
  (config) => {
    const token = getAdminToken();
    if (token) {
      // 관리자 전용 API 인증
      config.headers["X-Admin-Token"] = token;
      // 방문/생성/가입 카운터를 올리지 않도록 표시
      config.headers["X-Admin-Mode"] = "true";
    }
    return config;
  },
  (error) => Promise.reject(error)
);

instance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // 계측(조회 기록 등)처럼 사용자 흐름과 무관한 요청은 429가 와도 모달을 띄우지 않는다.
    if (error.response && error.response.status === 429 && !error.config?.silent) {
      Swal.fire({
        icon: "warning",
        title: "요청이 너무 많습니다",
        text: tooManyText(error.response.data),
        confirmButtonColor: theme.color.primary,
        confirmButtonText: "확인",
      });
    }
    return Promise.reject(error);
  }
);

export { instance };
