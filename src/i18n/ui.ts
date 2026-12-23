export const languages = { en: 'English', vi: 'Tiếng Việt' } as const;
export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];

const en = {
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.research': 'Research',
    'nav.projects': 'Projects',
    'nav.blog': 'Blog',
    'nav.series': 'Tutorials',
    'nav.menu': 'Menu',
    'theme.toggle': 'Switch light or dark theme',
    'post.draft': 'draft',
    'home.role': 'Research engineer in formal methods',
    'home.nameNote':
      'Lý is my family name and Kim my middle name. Please call me Kim Quyên, or just Quyên (say "kwee-en").',
    'home.intro':
      'I build tools that check programs and models: proof assistants, static analysers, model checkers. PhD in formal verification; Coq, OCaml, Rust and TypeScript day to day. Now at Télécom Paris.',
    'home.now': 'Now',
    'home.since': 'since',
    'home.ruleConclusion': 'software you can trust',
    'home.latest': 'Latest writing',
    'home.selected': 'Selected projects',
    'home.allProjects': 'All projects',
    'home.allPosts': 'All posts',
    'contact.email': 'Email',
    'contact.cv': 'CV (PDF)',
    'about.title': 'About',
    'about.lede': 'Fifteen years between research labs and industry, across France, China and Vietnam.',
    'about.experience': 'Experience',
    'about.education': 'Education',
    'about.collaborators': 'Collaborators',
    'about.collaborators.telecom': 'Télécom Paris',
    'about.collaborators.ens': 'ENS Paris',
    'about.collaborators.phd': 'Master internship and PhD',
    'about.languages': 'Languages',
    'about.languagesList': 'Vietnamese (native), English (professional), French (elementary).',
    'about.present': 'present',
    'about.contact': 'Contact',
    'research.title': 'Research',
    'research.lede':
      'Termination proofs, static analysis of rule-based models, and model checking of multi-agent systems.',
    'research.publications': 'Publications',
    'research.talks': 'Talks',
    'research.events': 'Conferences and schools attended',
    'research.slides': 'Slides',
    'kind.paper': 'paper',
    'kind.abstract': 'abstract',
    'kind.thesis': 'thesis',
    'kind.report': 'report',
    'projects.title': 'Projects',
    'projects.lede': 'Research tools from my work at Télécom Paris and before, apps, libraries and the code I write to learn. Private ones have a description but no link.',
    'projects.telecom': 'Télécom Paris',
    'projects.telecom.lede': 'Tools I work on in the ACES team: model checking for multi-agent systems, simulation, proof-assistant infrastructure, Software Heritage and IoT.',
    'projects.past-research': 'Past research',
    'projects.past-research.lede': 'KaSa from my time at Inria and ENS Paris; Rainbow and CoLoR from my master internship and PhD.',
    'projects.mobile': 'Mobile apps',
    'projects.mobile.lede': 'Offline-first apps for Android and iOS.',
    'projects.apps': 'Web, desktop and games',
    'projects.apps.lede': 'Web services, desktop programs and small games.',
    'projects.libraries': 'Libraries and algorithms',
    'projects.libraries.lede': 'Reusable code, concurrency and systems designs.',
    'projects.learning': 'Learning languages',
    'projects.learning.lede': 'Exercises and small programs written while learning a language or a field.',
    'projects.website': 'Website',
    'projects.private': 'private',
    'projects.code': 'Code',
    'blog.title': 'Blog',
    'blog.lede': 'Notes on programming, proofs and the things I build.',
    'blog.empty': 'No posts yet. The first one is on its way.',
    'blog.otherLang': 'Read in Vietnamese',
    'blog.onlyIn': 'Written in English',
    'blog.tagged': 'Tagged',
    'series.title': 'Tutorials',
    'series.lede': 'Programming series written to be read in order, one small step at a time.',
    'series.empty': 'The first series is being written.',
    'series.parts': 'parts',
    'series.part': 'Part',
    'series.prev': 'Previous',
    'series.next': 'Next',
    'series.contents': 'Contents',
    'footer.built': 'Built with Astro, hosted on GitHub Pages.',
    'notFound.title': 'Page not found',
    'notFound.body': 'This page does not exist, or it moved.',
    'notFound.home': 'Back to the home page',
};

export type UiKey = keyof typeof en;

// Typed against the English keys, so a missing Vietnamese string is a type error.
const vi: Record<UiKey, string> = {
    'nav.home': 'Trang chủ',
    'nav.about': 'Giới thiệu',
    'nav.research': 'Nghiên cứu',
    'nav.projects': 'Dự án',
    'nav.blog': 'Blog',
    'nav.series': 'Hướng dẫn',
    'nav.menu': 'Menu',
    'theme.toggle': 'Đổi giao diện sáng hoặc tối',
    'post.draft': 'nháp',
    'home.role': 'Kỹ sư nghiên cứu về phương pháp hình thức',
    'home.nameNote': 'Lý là họ, Kim là tên đệm. Bạn có thể gọi tôi là Kim Quyên hoặc Quyên.',
    'home.intro':
      'Tôi xây dựng công cụ kiểm tra chương trình và mô hình: trợ lý chứng minh, bộ phân tích tĩnh, bộ kiểm chứng mô hình. Tiến sĩ về kiểm chứng hình thức; hằng ngày làm việc với Coq, OCaml, Rust và TypeScript. Hiện làm tại Télécom Paris.',
    'home.now': 'Hiện tại',
    'home.since': 'từ',
    'home.ruleConclusion': 'phần mềm đáng tin cậy',
    'home.latest': 'Bài viết mới',
    'home.selected': 'Dự án tiêu biểu',
    'home.allProjects': 'Tất cả dự án',
    'home.allPosts': 'Tất cả bài viết',
    'contact.email': 'Email',
    'contact.cv': 'CV (PDF)',
    'about.title': 'Giới thiệu',
    'about.lede': 'Mười lăm năm giữa phòng thí nghiệm và doanh nghiệp, qua Pháp, Trung Quốc và Việt Nam.',
    'about.experience': 'Kinh nghiệm',
    'about.education': 'Học vấn',
    'about.collaborators': 'Cộng sự',
    'about.collaborators.telecom': 'Télécom Paris',
    'about.collaborators.ens': 'ENS Paris',
    'about.collaborators.phd': 'Thực tập thạc sĩ và tiến sĩ',
    'about.languages': 'Ngôn ngữ',
    'about.languagesList': 'Tiếng Việt (bản ngữ), tiếng Anh (làm việc chuyên nghiệp), tiếng Pháp (cơ bản).',
    'about.present': 'nay',
    'about.contact': 'Liên hệ',
    'research.title': 'Nghiên cứu',
    'research.lede':
      'Chứng minh tính dừng, phân tích tĩnh mô hình dựa trên luật, và kiểm chứng mô hình hệ đa tác tử.',
    'research.publications': 'Bài báo',
    'research.talks': 'Báo cáo',
    'research.events': 'Hội nghị và trường hè đã tham dự',
    'research.slides': 'Slide',
    'kind.paper': 'bài báo',
    'kind.abstract': 'tóm tắt',
    'kind.thesis': 'luận án',
    'kind.report': 'báo cáo',
    'projects.title': 'Dự án',
    'projects.lede': 'Công cụ nghiên cứu từ công việc ở Télécom Paris và trước đó, ứng dụng, thư viện và những đoạn code tôi viết để học. Dự án riêng tư chỉ có mô tả, không có link.',
    'projects.telecom': 'Télécom Paris',
    'projects.telecom.lede': 'Các công cụ tôi làm trong nhóm ACES: kiểm chứng mô hình cho hệ đa tác tử, mô phỏng, hạ tầng cho trợ lý chứng minh, Software Heritage và IoT.',
    'projects.past-research': 'Nghiên cứu trước đây',
    'projects.past-research.lede': 'KaSa từ thời gian tôi làm ở Inria và ENS Paris; Rainbow và CoLoR từ thời thực tập thạc sĩ và làm tiến sĩ.',
    'projects.mobile': 'Ứng dụng di động',
    'projects.mobile.lede': 'Ứng dụng chạy offline cho Android và iOS.',
    'projects.apps': 'Web, desktop và trò chơi',
    'projects.apps.lede': 'Dịch vụ web, chương trình desktop và trò chơi nhỏ.',
    'projects.libraries': 'Thư viện và thuật toán',
    'projects.libraries.lede': 'Code dùng lại được, xử lý song song và thiết kế hệ thống.',
    'projects.learning': 'Học ngôn ngữ',
    'projects.learning.lede': 'Bài tập và chương trình nhỏ viết khi học một ngôn ngữ hay một lĩnh vực.',
    'projects.website': 'Trang web',
    'projects.private': 'riêng tư',
    'projects.code': 'Code',
    'blog.title': 'Blog',
    'blog.lede': 'Ghi chép về lập trình, chứng minh và những thứ tôi làm.',
    'blog.empty': 'Chưa có bài nào. Bài đầu tiên sắp ra.',
    'blog.otherLang': 'Đọc bản tiếng Anh',
    'blog.onlyIn': 'Viết bằng tiếng Việt',
    'blog.tagged': 'Thẻ',
    'series.title': 'Hướng dẫn',
    'series.lede': 'Các series lập trình viết để đọc theo thứ tự, mỗi lần một bước nhỏ.',
    'series.empty': 'Series đầu tiên đang được viết.',
    'series.parts': 'bài',
    'series.part': 'Bài',
    'series.prev': 'Bài trước',
    'series.next': 'Bài sau',
    'series.contents': 'Mục lục',
    'footer.built': 'Làm bằng Astro, chạy trên GitHub Pages.',
    'notFound.title': 'Không tìm thấy trang',
    'notFound.body': 'Trang này không tồn tại hoặc đã được chuyển đi.',
    'notFound.home': 'Về trang chủ',
};

const ui: Record<Lang, Record<UiKey, string>> = { en, vi };

export function translator(lang: Lang) {
  return (key: UiKey): string => ui[lang][key];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'vi' : 'en';
}

/** Main sections in menu order; SectionIcon draws one icon per path. */
export const sections = [
  { key: 'nav.about', path: 'about' },
  { key: 'nav.research', path: 'research' },
  { key: 'nav.projects', path: 'projects' },
  { key: 'nav.blog', path: 'blog' },
  { key: 'nav.series', path: 'series' },
] as const satisfies readonly { key: UiKey; path: string }[];

export type SectionPath = (typeof sections)[number]['path'];

/** getStaticPaths for a page that exists once per language. */
export function langPaths() {
  return langs.map((lang) => ({ params: { lang } }));
}

export function parseLang(value: string | undefined): Lang {
  if (value !== undefined && value in languages) return value as Lang;
  throw new Error(`Unknown language "${value}"; expected one of ${langs.join(', ')}`);
}
