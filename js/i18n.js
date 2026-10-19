/* Fixed interface copy. Daily content belongs in data/site.yml. */
(() => {
  'use strict';
  const defaults = {
    languageLabel: { zh: '选择语言', en: 'Choose language' },
    languageZh: { zh: '中文', en: '中文' },
    languageEn: { zh: 'EN', en: 'EN' },
    socialsLabel: { zh: '社交与联系', en: 'Social and contact links' },
    projectsTitle: { zh: '做过的项目', en: 'Projects' },
    footerTagline: { zh: '记录与创造', en: 'Notes & creations' },
    pageTitle: { zh: '个人主页', en: 'Personal site' },
    skipToContent: { zh: '跳到主要内容', en: 'Skip to content' },
    loadError: { zh: '无法读取 data/site.yml，请检查文件及 YAML 格式后刷新重试。', en: 'Could not read data/site.yml. Check the file and YAML syntax, then refresh.' }
  };
  const clean = value => typeof value === 'string' ? value.trim() : '';
  function resolve(value, language) {
    for (const candidate of [...new Set([language, 'zh', 'en'])]) {
      if (clean(value?.[candidate])) return { text: clean(value[candidate]), lang: candidate === 'zh' ? 'zh-CN' : 'en' };
    }
    return { text: '', lang: language === 'zh' ? 'zh-CN' : 'en' };
  }
  const ui = (key, language) => resolve(defaults[key], language);
  function preferred() {
    try { return localStorage.getItem('preferred-lang') === 'en' ? 'en' : 'zh'; }
    catch { return 'zh'; }
  }
  function remember(language) {
    try { localStorage.setItem('preferred-lang', language); } catch { /* Storage is optional. */ }
  }
  window.SiteI18n = Object.freeze({ clean, resolve, ui, preferred, remember });
})();
