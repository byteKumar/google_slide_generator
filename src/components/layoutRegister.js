import TitleLayout from "./layouts/TitleLayout";
import TitleAndBodyLayout from "./layouts/TitleAndBodyLayout";
import TitleAndImageLayout from "./layouts/TitleAndImageLayout";
import TwoColumnLayout from "./layouts/TwoColumnLayout";
import MethodologySlide from "./layouts/MethodoloySlide";
import { API_ENDPOINTS } from "../config/api";

const layoutRegister = [
  // {
  //   key: "TITLE",
  //   name: "Title",
  //   component: TitleLayout,
  // },
  // {
  //   key: "TITLE_AND_BODY",
  //   name: "Title and Body",
  //   component: TitleAndBodyLayout,
  // },
  // {
  //   key: "TITLE_AND_IMAGE",
  //   name: "Title and Image",
  //   component: TitleAndImageLayout,
  // },
  // {
  //   key: "TITLE_AND_TWO_COLUMNS",
  //   name: "Title and Two Column",
  //   component: TwoColumnLayout,
  // },
  // {
  //   key: "METHODOLOGY",
  //   name: "Methodology",
  //   component: MethodologySlide,
  // },
];

const getContentModels = async () => {
  try {
    const response = await fetch(API_ENDPOINTS.CONTENT_MODELS, {
      credentials: "include",
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    const data = await response.json();
    // console.log("content models from server", data.contentModels);

    if (data.contentModels) {
      // console.log(JSON.stringify(data, null, 2));
      return data.contentModels;
    } else {
      console.log("Failed to fetch content models");
      return [];
    }
  } catch (error) {
    console.error("Error fetching content models:", error);
    return [];
  }
};

const getMappedLayoutsNames = async () => {
  try {
    const response = await fetch(API_ENDPOINTS.MAPPED_LAYOUTS_ID_NAME, {
      credentials: "include",
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    const data = await response.json();
    // console.log("mapped layouts from server", data.layouts);

    if (data.layouts) {
      // console.log(JSON.stringify(data, null, 2));
      return data.layouts;
    } else {
      console.log("Failed to fetch mapped layouts");
      return [];
    }
  } catch (error) {
    console.error("Error fetching mapped layouts:", error);
    return [];
  }
};

const data = await getContentModels();
const mappedLayouts = await getMappedLayoutsNames();

export { layoutRegister, data, mappedLayouts };
