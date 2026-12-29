const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (key, size = 20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${window.glyphs[key] || ''}</svg>`;
const num = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 3 });

const GOOGLE_G = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58v-3.1H1.27a12 12 0 0 0 0 10.78l4.01-3.1z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.1C6.23 6.87 8.88 4.76 12 4.76z"/></svg>`;

const NABD_MARK = `<svg class="lp-mark" width="42" height="32" viewBox="0 0 42 32" fill="none" aria-hidden="true">
  <path d="M4 28L12.5 4H19.5L22.5 18.5L28 4H35.5L26.5 28H19.5L16.2 13L11.5 28H4Z" fill="#C4FF00"/>
  <path d="M35.5 4L39.5 11.5L36.8 18.5L32.8 11L35.5 4Z" fill="#C4FF00" opacity=".55"/>
</svg>`;

const LIME_SWOOSH = `<svg class="lp-swoosh" viewBox="0 0 420 18" fill="none" preserveAspectRatio="none" aria-hidden="true">
  <path d="M4 13C105 3 275 1 416 9" stroke="#C4FF00" stroke-width="3.6" stroke-linecap="round"/>
</svg>`;

export function renderLanding({ pub = null, clubId = '', isPreview = false, user = null, authError = '', regState = null } = {}) {
  const clubName = pub?.clubName || 'نبض برو';
  const currency = pub?.currency || 'د.أ';
  const tagline = pub?.tagline || 'منصة وموقع متكامل لإدارة النادي الرياضي: العضويات، بطاقات QR، نقطة البيع، الحصص، المدربين، المالية والأرباح، والتغذية — كل ذلك في مكان واحد.';
  const hours = pub?.hours || 'السبت - الخميس: 6:00 صباحًا - 11:00 مساءً';
  const address = pub?.address || '';
  const phone = pub?.phone || '';
  const wa = pub?.whatsapp ? window.Nabd.formatWaPhone(pub.whatsapp) : '';
  const announcement = pub?.announcement || '';
  const plans = Array.isArray(pub?.plansSummary) ? pub.plansSummary : [];
  const classes = Array.isArray(pub?.classesSummary) ? pub.classesSummary : [];
  const trainers = Array.isArray(pub?.trainersSummary) ? pub.trainersSummary : [];
  const products = Array.isArray(pub?.productsSummary) ? pub.productsSummary : [];
  const goals = window.Nabd.goals || ['خسارة وزن', 'تضخيم عضلي', 'لياقة وتحمل', 'تنشيف', 'صحة عامة'];
  const canSubmitReg = Boolean(clubId && (isPreview || pub?.publicSiteEnabled !== false));

  const features = [
    ['Trophy', 'إدارة العضويات والعملاء', 'ملفات مشتركين شاملة، تجميد وتجديد ذكي، أرشيف، وتنبيهات انتهاء وواتساب.'],
    ['CalendarDays', 'الحصص والجدول الأسبوعي', 'تنظيم الحصص الجماعية، المدربين، السعة القصوى، وتسجيل الأعضاء بسهولة.'],
    ['Users', 'المدربون والموظفون وCRM', 'متابعة العملاء المحتملين وتحويلهم لمشتركين مع إدارة فريق العمل والعمولات.'],
    ['ChartColumn', 'المالية والأرباح والتقارير', 'دفتر مقبوضات ومصروفات وذمم وحساب صافي الربح بهامش دقيق وتقارير P&L.'],
    ['ShoppingBag', 'نقطة البيع والمتجر POS', 'بيع المكملات والمشروبات والتذاكر مع خصم المخزون تلقائيًا وإيصالات مطبوعة.'],
    ['Dumbbell', 'برامج تدريب وتغذية وInBody', 'خطط تمرين ووجبات قابلة للطباعة، تتبع قياسات الجسم، وحاسبة سعرات.']
  ];

  return `
  <div class="lp-wrap lp-neon">
    <header class="lp-nav">
      <div class="lp-in lp-nav-row">
        <a class="lp-brand" href="#lp-top">
          ${NABD_MARK}
          <span>${e(clubName)}</span>
        </a>
        <nav class="lp-links" aria-label="أقسام الموقع">
          <a href="#lp-features" class="active" data-lp-nav="lp-features">المميزات</a>
          <a href="#lp-plans" data-lp-nav="lp-plans">الباقات</a>
          <a href="#lp-store" data-lp-nav="lp-store">المتجر</a>
          <a href="#lp-classes" data-lp-nav="lp-classes">جدول الحصص</a>
          <a href="#lp-calc" data-lp-nav="lp-calc">حاسبة السعرات</a>
          <a href="#lp-register" data-lp-nav="lp-register">سجّل الآن</a>
        </nav>
        <div class="lp-nav-actions">
          ${isPreview
            ? `<button type="button" class="lp-white-pill" data-act="exitPreview">${icon('ArrowRight', 17)}<span>العودة للإدارة</span></button>`
            : user
              ? `<button type="button" class="lp-white-pill" data-act="enterApp">${icon('LayoutDashboard', 17)}<span>دخول لوحة الإدارة</span></button>`
              : `<button type="button" class="lp-white-pill" data-act="googleSignIn"><span>الدخول بحساب Google</span>${GOOGLE_G}</button>`
          }
        </div>
      </div>
    </header>

    ${announcement ? `<div class="lp-announce"><div class="lp-in">${icon('Megaphone', 17)}<span>${e(announcement)}</span></div></div>` : ''}

    <section class="lp-hero" id="lp-top">
      <div class="lp-hero-frame">
        <div class="lp-photo-stage" aria-hidden="true">
          <div class="lp-photo-canvas">
            <img class="lp-photo-img" src="/assets/aistudio/image_76fa876b.png" alt="">
            <div class="lp-photo-canvas-fade"></div>
            <div class="lp-float-badge lp-fb-qr">
              <span class="lp-fb-ic">${icon('ScanLine', 22)}</span>
              <div><strong>دخول فوري QR</strong><small>بطاقات عضوية جاهزة للطباعة</small></div>
            </div>
            <div class="lp-float-badge lp-fb-pl">
              <span class="lp-fb-ic">${icon('TrendingUp', 22)}</span>
              <div><strong>أرباح وخصومات</strong><small>تقارير P&amp;L واضحة ودقيقة</small></div>
            </div>
          </div>
          <div class="lp-photo-fade"></div>
        </div>

        <div class="lp-hero-shards" aria-hidden="true">
          <i class="lp-shard lp-s1"></i>
          <i class="lp-shard lp-s2"></i>
          <i class="lp-shard lp-s3"></i>
          <i class="lp-lime-bar lp-lb1"></i>
          <i class="lp-lime-bar lp-lb2"></i>
          <i class="lp-dots lp-d-right"></i>
        </div>

        <div class="lp-in lp-hero-content">
          <div class="lp-hero-copy">
            <div class="lp-kicker">${icon('Sparkles', 15)}<span>نظام إدارة الأندية الرياضية المتكامل</span></div>
            <h1>${e(clubName)}</h1>
            <div class="lp-subtitle-wrap">
              <span class="lp-subtitle">كل شيء لإدارة ناديك باحترافية</span>
              ${LIME_SWOOSH}
            </div>
            <p class="lp-lead">${e(tagline)}</p>
            ${authError ? `<div class="lp-error" role="alert">${icon('CircleAlert', 18)}<span>${e(authError)}</span></div>` : ''}
            <div class="lp-cta">
              ${isPreview
                ? `<button type="button" class="lp-lime-btn lp-btn-lg" data-act="exitPreview">${icon('LayoutDashboard', 19)}<span>العودة لإدارة النادي</span></button>`
                : `<button type="button" class="lp-lime-btn lp-btn-lg" data-act="googleSignIn">${GOOGLE_G}<span>ابدأ الآن – تسجيل الدخول بحساب Google</span></button>`
              }
              <a class="lp-dark-btn lp-btn-lg" href="#lp-features">${icon('ArrowLeft', 18)}<span>استكشف المميزات</span></a>
            </div>
            <div class="lp-trust">
              <span>${icon('Cloud', 19)}مزامنة سحابية آمنة</span>
              <i class="lp-sep"></i>
              <span>${icon('ShieldCheck', 19)}منصة موثوقة على الصفر</span>
              <i class="lp-sep"></i>
              <span>${icon('Users', 19)}16 وحدة إدارية متكاملة</span>
            </div>
          </div>
        </div>
      </div>

      <a class="lp-scroll-cue" href="#lp-features" aria-label="استكشف المميزات">
        ${icon('ChevronDown', 24)}${icon('ChevronDown', 24)}
      </a>
    </section>

    <section class="lp-section lp-feat-section" id="lp-features">
      <div class="lp-sec-decor" aria-hidden="true">
        <i class="lp-shard lp-sd-l"></i>
        <i class="lp-shard lp-sd-r"></i>
        <i class="lp-dots lp-d-left"></i>
      </div>
      <div class="lp-in">
        <div class="lp-head">
          <h2>كل أدوات النادي في منصة واحدة</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>صُممت لإدارة الاستقبال، العضويات، المدربين، المبيعات، والتقارير المالية بدون تعقيد.</p>
        </div>
        <div class="lp-feat-grid lp-feat-neon">
          ${features.map(([ic, title, desc]) => `
            <article class="lp-neon-card">
              <div class="lp-neon-icon">${icon(ic, 34)}</div>
              <h3>${title}</h3>
              <p>${desc}</p>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="lp-section lp-alt" id="lp-plans">
      <div class="lp-in">
        <div class="lp-head">
          <h2>باقات الاشتراك</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>اختر الباقة المناسبة لأهدافك الرياضية.</p>
        </div>
        ${plans.length ? `
          <div class="lp-plan-grid">
            ${plans.map((p, i) => `
              <article class="lp-plan lp-tier-${i % 3}">
                <span class="lp-plan-cat">${e(p.category || 'عضوية')}</span>
                <h3>${e(p.name)}</h3>
                <div class="lp-price"><bdi>${num((p.price || 0) / 1000)}</bdi> <small>${e(currency)}</small></div>
                <p class="lp-days">${e(p.days)} يوم</p>
                ${p.description ? `<p class="lp-plan-desc">${e(p.description)}</p>` : ''}
                ${canSubmitReg ? `<a class="lp-lime-btn" href="#lp-register" data-act="pickPublicPlan" data-id="${e(p.name)}">${icon('UserPlus', 17)}سجّل في هذه الباقة</a>` : wa ? `<a class="lp-lime-btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/${e(wa)}?text=${encodeURIComponent('مرحبًا، أرغب بالاشتراك في باقة: ' + p.name)}">${icon('MessageCircle', 17)}اشترك الآن</a>` : `<button type="button" class="lp-dark-btn" data-act="googleSignIn">${icon('LogIn', 17)}إدارة الباقات</button>`}
              </article>
            `).join('')}
          </div>
        ` : `<div class="lp-empty">${icon('WalletCards', 30)}<b>لم تُضف باقات عامة بعد</b><p>سجّل الدخول بحساب Google لإضافة باقات النادي ونشرها هنا فورًا.</p></div>`}
      </div>
    </section>

    <section class="lp-section" id="lp-store">
      <div class="lp-in">
        <div class="lp-head">
          <h2>متجر النادي والمكملات</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>مكملات غذائية، مشروبات طاقة، وتذاكر يومية مرتبطة مباشرة بنقطة البيع POS.</p>
        </div>
        ${products.length ? `
          <div class="lp-store-grid">
            ${products.map(pr => `
              <article class="lp-neon-card lp-prod-card">
                <div class="line">
                  <span class="lp-plan-cat">${e(pr.category || 'متجر')}</span>
                  <span class="tag ${pr.inStock ? 'active' : 'expired'}">${pr.inStock ? 'متوفر' : 'نفد المخزون'}</span>
                </div>
                <h3>${e(pr.name)}</h3>
                <div class="lp-price sm"><bdi>${num((pr.salePrice || 0) / 1000)}</bdi> <small>${e(currency)}</small></div>
                ${pr.inStock ? (canSubmitReg ? `<a class="lp-dark-btn" href="#lp-register" data-act="pickPublicPlan" data-id="${e('طلب منتج: ' + pr.name)}">${icon('ShoppingBag', 16)}احجز من المتجر</a>` : wa ? `<a class="lp-dark-btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/${e(wa)}?text=${encodeURIComponent('مرحبًا، أرغب بحجز المنتج: ' + pr.name)}">${icon('MessageCircle', 16)}اطلب عبر واتساب</a>` : '') : ''}
              </article>
            `).join('')}
          </div>
        ` : `<div class="lp-empty">${icon('ShoppingBag', 30)}<b>المتجر جاهز لإضافة منتجاتك</b><p>أضف المكملات والمشروبات والتذاكر من قسم نقطة البيع (POS) لتظهر هنا تلقائيًا للزوار.</p></div>`}
      </div>
    </section>

    <section class="lp-section lp-alt" id="lp-classes">
      <div class="lp-in">
        <div class="lp-head">
          <h2>جدول الحصص الجماعية</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>تعرّف على مواعيد الحصص الأسبوعية والمدربين.</p>
        </div>
        ${classes.length ? `
          <div class="lp-class-grid">
            ${classes.map(c => `
              <article class="lp-neon-card lp-class">
                <div class="line"><span class="lp-plan-cat">${e(c.dayOfWeek)}</span><bdi class="lp-time">${e(c.startTime)}</bdi></div>
                <h3>${e(c.name)}</h3>
                <p>${e(c.category || 'حصة جماعية')} · ${e(c.durationMin)} دقيقة${c.room ? ' · ' + e(c.room) : ''}</p>
                ${c.trainerName ? `<small>${icon('Award', 14)} ${e(c.trainerName)}</small>` : ''}
              </article>
            `).join('')}
          </div>
        ` : `<div class="lp-empty">${icon('CalendarDays', 30)}<b>جدول الحصص فارغ حاليًا</b><p>أضف حصصك الجماعية من لوحة الإدارة لتظهر تلقائيًا للزوار.</p></div>`}
      </div>
    </section>

    <section class="lp-section lp-alt" id="lp-trainers">
      <div class="lp-in">
        <div class="lp-head">
          <h2>فريق المدربين</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>نخبة من المدربين المعتمدين لمساعدتك على تحقيق هدفك.</p>
        </div>
        ${trainers.length ? `
          <div class="lp-feat-grid">
            ${trainers.map(t => `
              <article class="lp-neon-card lp-trainer">
                <span class="face letters f${Math.abs(t.name.charCodeAt(0) || 0) % 4}">${e(t.name.split(' ').slice(0, 2).map(s => s[0]).join(''))}</span>
                <h3>${e(t.name)}</h3>
                <span class="lp-plan-cat">${e(t.specialty || t.role)}</span>
                ${t.bio ? `<p>${e(t.bio)}</p>` : ''}
              </article>
            `).join('')}
          </div>
        ` : `<div class="lp-empty">${icon('UserCog', 30)}<b>لم يُضف مدربون بعد</b><p>أضف المدربين من لوحة التحكم وفعّل عرضهم في الموقع العام.</p></div>`}
      </div>
    </section>

    <section class="lp-section" id="lp-calc">
      <div class="lp-in">
        <div class="lp-head">
          <h2>حاسبة السعرات ومؤشر كتلة الجسم</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>احسب احتياجك اليومي من السعرات والبروتين والكارب والدهون فورًا.</p>
        </div>
        <div class="lp-calc-panel">
          <form id="lpCalcForm" class="lp-calc-form">
            <div class="pair">
              <label class="field">الوزن (كجم)<input name="weight" type="number" min="25" max="300" step="0.5" value="75" required></label>
              <label class="field">الطول (سم)<input name="height" type="number" min="100" max="240" value="175" required></label>
            </div>
            <div class="pair">
              <label class="field">العمر<input name="age" type="number" min="12" max="100" value="26" required></label>
              <label class="field">الجنس<select name="gender"><option value="male">ذكر</option><option value="female">أنثى</option></select></label>
            </div>
            <div class="pair">
              <label class="field">مستوى النشاط<select name="activity">
                <option value="1.2">خامل (بدون تمرين)</option>
                <option value="1.375">خفيف (1-3 أيام)</option>
                <option value="1.55" selected>متوسط (3-5 أيام)</option>
                <option value="1.725">عالي (6-7 أيام)</option>
                <option value="1.9">رياضي محترف</option>
              </select></label>
              <label class="field">الهدف<select name="goal">
                <option value="cut">خسارة دهون وتنشيف</option>
                <option value="maintain" selected>تثبيت الوزن</option>
                <option value="bulk">بناء عضلات وتضخيم</option>
              </select></label>
            </div>
            <button type="submit" class="lp-lime-btn">${icon('Calculator', 18)}احسب احتياجي الآن</button>
          </form>
          <div id="lpCalcOut" class="lp-calc-out">
            <div class="lp-empty-sm">${icon('Flame', 30)}<b>أدخل بياناتك واضغط «احسب احتياجي الآن»</b></div>
          </div>
        </div>
      </div>
    </section>

    <section class="lp-section lp-reg-section" id="lp-register">
      <div class="lp-in">
        <div class="lp-head">
          <h2>سجّل عضويتك أو احجز حصة تجريبية</h2>
          <div class="lp-head-swoosh">${LIME_SWOOSH}</div>
          <p>أرسل بياناتك الآن وسيتواصل معك فريق النادي مباشرة لتفعيل اشتراكك وإصدار بطاقة QR.</p>
        </div>
        <div class="lp-reg-panel">
          <div class="lp-reg-info">
            <h3>لماذا تنضم إلى ${e(clubName)}؟</h3>
            <ul class="lp-reg-list">
              <li>${icon('CircleCheck', 18)}<span>بطاقة دخول فورية برمز QR ومتابعة كاملة للحضور.</span></li>
              <li>${icon('CircleCheck', 18)}<span>خطط تدريب وتغذية مخصصة حسب هدفك الرياضي.</span></li>
              <li>${icon('CircleCheck', 18)}<span>متابعة قياسات InBody وحساب السعرات والماكروز.</span></li>
              <li>${icon('CircleCheck', 18)}<span>إدارة سحابية سريعة وآمنة لكل طلبات الاشتراك.</span></li>
            </ul>
            ${wa ? `<a class="lp-dark-btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/${e(wa)}">${icon('MessageCircle', 18)}أو تواصل مباشرة عبر واتساب</a>` : ''}
          </div>
          <div class="lp-reg-form-wrap">
            ${regState?.ok ? `
              <div class="lp-reg-success">
                ${icon('CircleCheck', 44)}
                <h3>تم استلام طلب تسجيلك بنجاح!</h3>
                <p>شكرًا لك يا <b>${e(regState.name || '')}</b>. تم حفظ طلبك في نظام إدارة النادي وسيتواصل معك فريقنا قريبًا.</p>
                <button type="button" class="lp-dark-btn" data-act="resetRegForm">${icon('Plus', 17)}إرسال طلب تسجيل آخر</button>
              </div>
            ` : canSubmitReg ? `
              <form id="lpRegForm" class="lp-reg-form" data-club-id="${e(clubId)}">
                ${regState?.err ? `<div class="lp-error" role="alert">${icon('CircleAlert', 18)}<span>${e(regState.err)}</span></div>` : ''}
                <div class="pair">
                  <label class="field">الاسم الكامل *<input name="name" type="text" minlength="2" maxlength="80" required placeholder="مثال: أحمد محمد"></label>
                  <label class="field">رقم الهاتف / واتساب *<input name="phone" type="tel" dir="ltr" maxlength="30" required placeholder="07XXXXXXXX"></label>
                </div>
                <div class="pair">
                  <label class="field">البريد الإلكتروني (اختياري)<input name="email" type="email" dir="ltr" maxlength="120" placeholder="you@example.com"></label>
                  <label class="field">الهدف الرياضي<select name="goal">${goals.map(g => `<option value="${e(g)}">${e(g)}</option>`).join('')}</select></label>
                </div>
                <label class="field">الباقة أو الطلب المطلوب<input id="lpRegPlan" name="planName" list="lpPlansList" maxlength="80" value="${e(regState?.planName || '')}" placeholder="اختر باقة أو اكتب استفسارك">
                  <datalist id="lpPlansList">${plans.map(p => `<option value="${e(p.name)}"></option>`).join('')}<option value="حصة تجريبية مجانية"></option></datalist>
                </label>
                <label class="field">ملاحظات إضافية<textarea name="note" rows="2" maxlength="400" placeholder="الوقت المناسب للتواصل أو أي تفاصيل أخرى"></textarea></label>
                <button type="submit" class="lp-lime-btn lp-btn-lg">${icon('Send', 18)}إرسال طلب التسجيل</button>
              </form>
            ` : `
              <div class="lp-reg-cta-box">
                ${icon('ShieldCheck', 36)}
                <h3>أدر ناديك واستقبل طلبات التسجيل فورًا</h3>
                <p>سجّل الدخول بحساب Google لتفعيل رابط ناديك الخاص واستقبال طلبات المشتركين مباشرة في لوحة الإدارة.</p>
                <button type="button" class="lp-lime-btn lp-btn-lg" data-act="googleSignIn">${GOOGLE_G}<span>دخول / تسجيل بحساب Google</span></button>
              </div>
            `}
          </div>
        </div>
      </div>
    </section>

    <footer class="lp-footer">
      <div class="lp-in lp-foot-row">
        <div>
          <a class="lp-brand" href="#lp-top">${NABD_MARK}<span>${e(clubName)}</span></a>
          <p class="lp-foot-meta">${icon('Clock3', 15)} ${e(hours)}</p>
          ${address ? `<p class="lp-foot-meta">${icon('MapPin', 15)} ${e(address)}</p>` : ''}
          ${phone ? `<p class="lp-foot-meta">${icon('Phone', 15)} <bdi>${e(phone)}</bdi></p>` : ''}
        </div>
        <div class="lp-foot-actions">
          ${wa ? `<a class="lp-dark-btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/${e(wa)}">${icon('MessageCircle', 17)}واتساب</a>` : ''}
          ${!isPreview ? `<button type="button" class="lp-lime-btn" data-act="googleSignIn">${icon('LogIn', 17)}لوحة إدارة النادي</button>` : `<button type="button" class="lp-lime-btn" data-act="exitPreview">${icon('ArrowRight', 17)}العودة للوحة الإدارة</button>`}
        </div>
      </div>
    </footer>
  </div>`;
}
