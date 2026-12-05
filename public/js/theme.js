// Sets the site theme before the first paint (classic script in <head>: no flash of the default theme). Strike is the
// default and has no attribute. The sim's own "Interface" setting (xivsim.ui) is separate.
try {
  if (localStorage.getItem('xivsim.site.theme') === 'ffxiv') document.documentElement.dataset.theme = 'ffxiv';
} catch (_) { /* storage blocked: the default theme */ }
