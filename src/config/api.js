// API Configuration
const isDevelopment = import.meta.env.MODE === "development";

export const API_BASE_URL = isDevelopment
  ? "http://localhost:5000/api"
  : import.meta.env.VITE_API_URL || window.location.origin + "/api";

export const API_ENDPOINTS = {
  // Auth endpoints
  AUTH: `${API_BASE_URL}/auth`,
  AUTH_STATUS: `${API_BASE_URL}/auth/status`,
  LOGOUT: `${API_BASE_URL}/auth/logout`,

  // Presentation endpoints
  CREATE_PRESENTATION: `${API_BASE_URL}/presentation/create-presentation`,
  UPDATE_PRESENTATION_TITLE: `${API_BASE_URL}/presentation/update-presentation-title`,
  CREATE_AKQA_PRESENTATION: `${API_BASE_URL}/presentation/create/akqa`,
  CHECK_PPT_ACCESS: `${API_BASE_URL}/presentation/access/`,

  // PPT endpoints
  PPT_GET: `${API_BASE_URL}/ppt/get`,
  PPT_UPDATE: `${API_BASE_URL}/ppt/update`,
  DELETE_SLIDE: `${API_BASE_URL}/slide/delete`,

  // API endpoints
  CREATE_SLIDE: `${API_BASE_URL}/presentation/create`,
  THEMES: `${API_BASE_URL}/themes`,
  CONTENT_MODELS: `${API_BASE_URL}/content-models`,
  MAPPED_LAYOUTS_ID_NAME: `${API_BASE_URL}/layouts-id-name`,
};

export default API_ENDPOINTS;
