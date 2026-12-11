/* Hasiba.online - Ad Loader & Ad Slot Management */
function loadAds() {
  // Replace with AdSense code here
  var slots = document.querySelectorAll('.ads-slot[data-slot]');
  if (!slots.length) return;

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var slot = entry.target;
          slot.setAttribute('data-ad-ready', 'true');
          obs.unobserve(slot);
        }
      });
    }, { rootMargin: '120px 0px' });

    slots.forEach(function (s) {
      observer.observe(s);
    });
  } else {
    slots.forEach(function (s) {
      s.setAttribute('data-ad-ready', 'true');
    });
  }
}

document.addEventListener('DOMContentLoaded', function () {
  var mobileAd = document.querySelector('.ads-mobile-sticky');
  if (mobileAd) {
    document.body.classList.add('has-mobile-sticky-ad');
    var closeBtn = mobileAd.querySelector('.ads-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        mobileAd.classList.add('closed');
        document.body.classList.remove('has-mobile-sticky-ad');
      });
    }
  }
  loadAds();
});

window.loadAds = loadAds;
