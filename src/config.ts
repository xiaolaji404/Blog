export const site = {
  title: "星陨的博客",
  name: "星陨",
  role: "运维工程师",
  description: "记录运维与云原生实践，分享技术资料的翻译、阅读与思考。",
  intro: "一名运维工程师的工作与学习记录。关注可观测性、云原生，也分享技术资料的翻译与自己的解读。",
  github: "https://github.com/xiaolaji404",
  repository: "https://github.com/xiaolaji404/Blog",
  timezone: "Asia/Shanghai",
};
export const topics = [
  {
    id: "linux",
    name: "Linux 与环境",
    description: "系统、工具与运行环境的实践记录。",
    icon: "terminal",
  },
  {
    id: "engineering",
    name: "工程实践",
    description: "开发协作、工作流程与经验整理。",
    icon: "layers",
  },
  {
    id: "performance",
    name: "性能与可观测性",
    description: "从指标、日志与链路中理解系统。",
    icon: "activity",
  },
] as const;
export const typeLabels = { original: "原创", translation: "译文", interpretation: "解读" };
