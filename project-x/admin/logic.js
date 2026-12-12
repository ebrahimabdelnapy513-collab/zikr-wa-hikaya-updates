// PROJECT X — منطق لوحة الإدارة (مشترك بين المتصفح والاختبارات)
// لا محتوى تجريبي: الكتالوج يبدأ فارغًا، ولا يُنشر عنصر ظاهر بلا صاحب حقوق.
(function (root) {
  'use strict';

  function emptyCatalog() {
    return {
      version: 1,
      updatedAt: null,
      categories: ['دراما', 'أكشن', 'كوميديا', 'غموض', 'تاريخي', 'جريمة', 'حواري', 'قصص', 'أطفال', 'وثائقي'],
      items: [],      // أفلام / مسلسلات / برامج / بودكاست
      channels: [],   // بث مباشر
      matches: []     // رياضة
    };
  }

  function newId(prefix) {
    return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function isHttpUrl(u) {
    return typeof u === 'string' && /^https?:\/\/[^\s]+$/i.test(u.trim());
  }

  // التحقق قبل الحفظ/النشر. يرجع مصفوفة أخطاء عربية (فارغة = سليم).
  function validateItem(item) {
    var errors = [];
    if (!item.title || !item.title.trim()) errors.push('العنوان مطلوب');
    if (['movie', 'series', 'program', 'podcast'].indexOf(item.type) < 0) errors.push('نوع المحتوى غير صالح');
    if (item.streamUrl && !isHttpUrl(item.streamUrl)) errors.push('رابط التشغيل يجب أن يبدأ بـ http أو https');
    if (item.posterUrl && !isHttpUrl(item.posterUrl)) errors.push('رابط البوستر غير صالح');
    if (item.visible) {
      if (!item.rightsHolder || !item.rightsHolder.trim())
        errors.push('لا يمكن إظهار محتوى بلا صاحب حقوق موثّق');
      if (!item.streamUrl && item.type !== 'series')
        errors.push('المحتوى الظاهر يحتاج رابط تشغيل قانونيًا (أو أخفِه حتى يتوفر)');
    }
    if (item.licenseStart && item.licenseEnd && item.licenseEnd < item.licenseStart)
      errors.push('تاريخ انتهاء الترخيص قبل تاريخ بدايته');
    (item.seasons || []).forEach(function (s) {
      (s.episodes || []).forEach(function (e) {
        if (!e.title || !e.title.trim()) errors.push('حلقة بلا عنوان في الموسم ' + s.number);
        if (e.streamUrl && !isHttpUrl(e.streamUrl)) errors.push('رابط حلقة «' + e.title + '» غير صالح');
      });
    });
    return errors;
  }

  function validateChannel(ch) {
    var errors = [];
    if (!ch.name || !ch.name.trim()) errors.push('اسم القناة مطلوب');
    if (ch.streamUrl && !isHttpUrl(ch.streamUrl)) errors.push('رابط بث القناة غير صالح');
    if (ch.visible) {
      if (!ch.rightsHolder || !ch.rightsHolder.trim()) errors.push('لا يمكن إظهار قناة بلا صاحب حقوق');
      if (!ch.streamUrl) errors.push('القناة الظاهرة تحتاج رابط بث مرخّصًا');
    }
    return errors;
  }

  function validateMatch(m) {
    var errors = [];
    if (!m.home || !m.away) errors.push('الفريقان مطلوبان');
    if (!m.kickoff) errors.push('موعد المباراة مطلوب');
    return errors;
  }

  function upsert(list, entity) {
    var i = list.findIndex(function (x) { return x.id === entity.id; });
    if (i >= 0) list[i] = entity; else list.push(entity);
    return list;
  }

  function removeById(list, id) {
    return list.filter(function (x) { return x.id !== id; });
  }

  function searchItems(items, query) {
    var q = (query || '').trim();
    if (!q) return items.slice();
    return items.filter(function (i) {
      return (i.title || '').indexOf(q) >= 0 || (i.category || '').indexOf(q) >= 0;
    });
  }

  // ما يراه المستخدم في التطبيق: ظاهر + ترخيص سارٍ فقط (إيقاف تلقائي بعد الانتهاء).
  function isLicensedNow(entity, nowMs) {
    if (!entity.rightsHolder || !entity.rightsHolder.trim()) return false;
    if (entity.licenseStart && nowMs < Date.parse(entity.licenseStart)) return false;
    if (entity.licenseEnd && nowMs > Date.parse(entity.licenseEnd)) return false;
    return true;
  }

  function visibleForApp(catalog, nowMs) {
    nowMs = nowMs || Date.now();
    return {
      items: catalog.items.filter(function (i) { return i.visible && isLicensedNow(i, nowMs); }),
      channels: catalog.channels.filter(function (c) { return c.visible && isLicensedNow(c, nowMs); }),
      matches: catalog.matches.filter(function (m) { return m.visible !== false; })
    };
  }

  var api = {
    emptyCatalog: emptyCatalog, newId: newId, isHttpUrl: isHttpUrl,
    validateItem: validateItem, validateChannel: validateChannel, validateMatch: validateMatch,
    upsert: upsert, removeById: removeById, searchItems: searchItems,
    isLicensedNow: isLicensedNow, visibleForApp: visibleForApp
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ProjectXLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
