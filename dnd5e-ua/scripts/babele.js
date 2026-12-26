// Реєструє українські переклади вмісту компендіумів (книги гравця тощо) у Babele.
// Babele вимагає реєстрації саме в хуку babele.init — до запуску сесії перекладу.
// Файли лежать прямо в теці compendium/ і називаються <колекція>.json,
// наприклад dnd-players-handbook.origins.json. Записи ключуються за _id документа.
//
// Конвертер «dnd5e-ua.postupy» (2026-10-15): назви й підказки поступів (system.advancement) — стовпці таблиці класу
// (ScaleValue: «Ушкодження люті», «Лють»…), кроки вікна підвищення рівня, вкладка «Поступ». У файлі збірника:
//   "mapping": { "advancement": { "path": "system.advancement", "converter": "dnd5e-ua.postupy" } }
//   запис: "advancement": { "<_id поступу>": { "title"?: "…", "hint"?: "…" } }
// Ключ — _id поступу (у копіях на аркушах і в готових персонажах він той самий, що в записі).
// Назва поступу в даних книги — title, після міграції dnd5e 6 — name: пишемо в те поле, яке є.
// ScaleValue без явного configuration.identifier: dnd5e бере identifier з назви (formatIdentifier, dnd5e.mjs:185,
// ScaleValueAdvancement#identifier) — кирилицю він викидає, і @scale.<клас>.<…> у формулах («rages», «brutal-strike»)
// зламався б. Тому перед заміною назви конвертер записує identifier, виведений з англійської назви, явно.
const formatIdentifier = (назва) => {
  const f = globalThis.dnd5e?.utils?.formatIdentifier;
  if (typeof f === "function") return f(назва);
  return String(назва).replaceAll(/(\w+)([\\|/])(\w+)/g, "$1-$3").slugify({ strict: true });
};

function перекластиПоступ(поступ, переклад) {
  if (!поступ || typeof поступ !== "object" || !переклад || typeof переклад !== "object") return поступ;
  const out = foundry.utils.deepClone(поступ);
  const поле = ("title" in out) ? "title" : "name";
  const англійська = String(out.title || out.name || "");
  if ((typeof переклад.title === "string") && переклад.title.trim()) {
    if ((out.type === "ScaleValue") && англійська && !out.configuration?.identifier) {
      out.configuration = { ...(out.configuration ?? {}), identifier: formatIdentifier(англійська) };
    }
    out[поле] = переклад.title;
  }
  if ((typeof переклад.hint === "string") && переклад.hint.trim()) out.hint = переклад.hint;
  return out;
}

/** Конвертер Babele (функція: value, translation, data…): system.advancement — об'єкт за _id чи старий масив. */
function postupy(value, translation) {
  if (!value || !translation || (typeof translation !== "object")) return value;
  if (Array.isArray(value)) return value.map(поступ => перекластиПоступ(поступ, translation[поступ?._id]));
  return Object.fromEntries(Object.entries(value).map(([id, поступ]) => [id, перекластиПоступ(поступ, translation[поступ?._id ?? id])]));
}

// Конвертер «dnd5e-ua.zacharuvannia» (2026-10-17): назва предмета, яку задає зачарування dnd5e — ефект типу enchantment
// зі зміною name у режимі override: «Mithral {}», «Vicious {}», «{} of the War Mage, +1». dnd5e підставляє в «{}» назву
// самого предмета (applyChangeField, dnd5e.mjs:7751), а вона вже українська — виходило «Mithral Лати». Переклад — ПОВНА
// назва без «{}» («Міфрилові лати»): прикметник мусить узгоджуватись з родом і числом предмета. У файлі збірника:
//   "mapping": { "items": { …, "mapping": { "effects": { …, "mapping": {
//     "nameChange": { "path": "system.changes", "converter": "dnd5e-ua.zacharuvannia" } } } } } }
//   запис ефекту вкладеного предмета: "nameChange": "Міфрилові лати"
// Шаблони «Книги гравця» (фаза 2а): закляття й здібності, які dnd5e копіює на чужу зброю чи закляття гравця, — «{} (True
// Strike)» (override) чи «, Pact Weapon» (режим add — рядок дописується в кінець назви; пробіл на початку Foundry
// обрізає, тож суфікс — через кому). Переклад: «{} (Справжній удар)», «, Угода клинка». Мапа "effects" — тоді прямо в
// мапі збірника предметів. Add зі «{}» у даних — вада джерела («Magic {} +3»: dnd5e дописав би «Довгий мечMagic {} +3»),
// тож такій зміні з перекладом зі «{}» конвертер ставить override — «{}» підставляється, як у +1 і +2.
// Без extract навмисно: оригінальних змін ефектів Babele не запам'ятовує (flags.babele.originalPayload — як і було).
// Інші тексти, які дописує ефект (2026-12-25): мови («;all spoken or signed languages»), чуття, опис, «на картці чату», назва
// невпізнаного, особлива ціль — "changeTexts": { "<_id зміни>": "…" }. Ключ — _id, бо ефект дописує в те саме поле й двічі
// («Бачення невидимого»). Обидва поля мапи ведуть у system.changes, а Babele лишає масив останнього, тож кожен виклик накладає
// і nameChange, і changeTexts: увесь запис ефекту Babele дає п'ятим аргументом.
const ЗМІНИ_НАЗВИ = new Set(["override", "add"]);
const єТекст = (т) => (typeof т === "string") && !!т.trim();
function zacharuvannia(value, translation, _джерело, _збірник, запис) {
  const назва = запис ? запис.nameChange : translation, тексти = запис?.changeTexts ?? {};
  if (!Array.isArray(value) || !(єТекст(назва) || Object.values(тексти).some(єТекст))) return value;
  return value.map(зміна => {
    const текст = тексти[зміна?._id] ?? (((зміна?.key === "name") && ЗМІНИ_НАЗВИ.has(зміна.type)) ? назва : null);
    if (!єТекст(текст)) return зміна;
    // system.target змінюється об'єктом: текст у ньому — лише особлива умова цілі
    const ціль = (зміна.value !== null) && (typeof зміна.value === "object");
    const нова = { ...зміна, value: ціль ? { ...зміна.value, affects: { ...зміна.value.affects, special: текст } } : текст };
    if ((зміна.type === "add") && текст.includes("{}")) нова.type = "override";
    return нова;
  });
}

Hooks.once("babele.init", (babele) => {
  babele.register({ module: "dnd5e-ua", lang: "uk", dir: "compendium" });
  babele.registerConverters({ "dnd5e-ua.postupy": postupy, "dnd5e-ua.zacharuvannia": zacharuvannia });
});

// Розбиті ключі dnd5e 6.1.2 (2026-12-24). На 6.0.5 за ключем лежить рядок («DND5E.CHATMESSAGE.Button.rollAttack»), на 6.1.2 —
// об'єкт (.Full / .Short; у DND5E.Feature.Species — .Label / .LabelLegacy / .Lineage). В одному uk.json обидві форми за тим самим
// ключем не вмістити, тож рядки лишаються де були, а об'єкти — окремою гілкою DND5EUA_ROZBYTI.<повний ключ>.<частина>.
// Підставляємо за формою даних, не за номером версії: якщо в англійському запасному (_fallback) за ключем об'єкт, а в нашому
// перекладі — рядок, кладемо туди наш об'єкт. На 6.0.5 англійський — рядок, тож нічого не міняється; повторний виклик — теж.
// Порядок у ядрі 14.368: init → завантаження перекладів → i18nInit → setup. Хук dnd5e на i18nInit стоїть раніше за наш і вже
// переклав підписи CONFIG (preLocalize featureTypes): «Species Feature» у CONFIG.DND5E.featureTypes.race лишився б англійським —
// його теж міняємо, якщо там саме англійський рядок. Решта 11 ключів читаються під час малювання.
const РОЗБИТІ = "DND5EUA_ROZBYTI";
const обєкт = (x) => (x !== null) && (typeof x === "object") && !Array.isArray(x);
function підставитиРозбиті(i18n = globalThis.game?.i18n, config = globalThis.CONFIG) {
  if (String(i18n?.lang ?? "").split(".")[0] !== "uk") return 0;
  const наші = i18n.translations?.[РОЗБИТІ];
  if (!обєкт(наші)) return 0;
  const { getProperty, setProperty, deepClone } = foundry.utils;
  const англ = i18n._fallback ?? {};
  let підставлено = 0;
  const обійти = (вузол, шлях) => {
    for (const [ключ, значення] of Object.entries(вузол)) {
      if (!обєкт(значення)) continue;
      const повний = шлях ? `${шлях}.${ключ}` : ключ;
      if (обєкт(getProperty(англ, повний)) && (typeof getProperty(i18n.translations, повний) === "string")) {
        setProperty(i18n.translations, повний, deepClone(значення));
        підставлено++;
      } else обійти(значення, повний);
    }
  };
  обійти(наші, "");
  // Підписи виду в CONFIG, які dnd5e уже переклав (на англійську, бо наш рядок не мав .Label): англійське → наше
  const вид = config?.DND5E?.featureTypes?.race;
  const англВид = getProperty(англ, "DND5E.Feature.Species"), нашВид = getProperty(i18n.translations, "DND5E.Feature.Species");
  if (обєкт(вид) && обєкт(англВид) && обєкт(нашВид)) {
    const замінити = (о) => {
      for (const [поле, т] of Object.entries(о)) {
        const частина = Object.keys(англВид).find(ч => (typeof т === "string") && (англВид[ч] === т));
        if (частина && (typeof нашВид[частина] === "string")) о[поле] = нашВид[частина];
      }
    };
    замінити(вид);
    if (обєкт(вид.subtypes)) замінити(вид.subtypes);
  }
  return підставлено;
}
Hooks.once("i18nInit", () => {
  try { підставитиРозбиті(); }
  catch (помилка) { console.warn("dnd5e-ua | розбиті ключі dnd5e 6.1.2 не підставлено", помилка); }
});

// Вікно збірника, відкрите до готовності Babele (2026-12-22). Babele вантажить переклад після входу у світ (хук ready), а
// бічна панель працює раніше: вікно, відкрите в ці секунди, намальоване зі старим індексом — «Alarm», «Animal Friendship»…
// Застосувавши переклад, Babele перебудовує індекси й дерева, але перемальовує лише список збірників (ui.compendium), а не
// відкриті вікна, — тож робимо це тут. Без force закриті вікна лишаються закритими. Заголовок рамки Foundry на повторному
// малюванні сам не міняє (ApplicationV2#_configureRenderOptions) — передаємо його явно.
Hooks.once("babele.ready", () => {
  for (const збірник of game.packs) {
    try { збірник.render(false, { window: { title: збірник.title } }); }
    catch (err) { console.error(`dnd5e-ua | вікно збірника «${збірник.collection}» не перемальовано`, err); }   // решта — далі
  }
});

// Базові предмети SRD (2026-10-16): у compendium/dnd5e.equipment24.json — ЛИШЕ назви 87 базових предметів (зброя,
// обладунки, щит, інструменти): dnd5e бере їх з індексу цього збірника у виборі володінь, на вкладці «Розвиток», у блоці
// «Інструменти» аркуша. Описи SRD не перекладаємо. З 2026-10-17 — ще 3 назви поза CONFIG (Unarmed Strike ×2,
// Three-dragon ante): у теках збірника вони стоять серед базових.
// Побічний ефект без цього хука: вкладена копія такого предмета (спорядження монстрів SRD dnd5e.actors24 — «Shield»
// гоблінів і вартових, інструменти готових персонажів) шукає переклад за джерелом (_stats.compendiumSource) і тепер
// знаходить його в dnd5e.equipment24 — лише назву. Досі Babele, не знайшовши там нічого, брав для неї повний переклад
// «Книги гравця» (той самий _id, «phbarmShield0000»), з описом. Тож копії — переклад книги. Сам базовий предмет (запис
// збірника й індексу, _id — ключ запису) лишається лише з назвою.
// Порядок злиття (2026-10-17): книга ПОВЕРХ перекладу з файлу SRD. Той, крім назви (вона та сама — збирач звіряє),
// несе й поля, які мапа Item лише переписала з оригіналу: ефекти копії англійською. Навпаки (SRD поверх книги, як було
// 16.10) у копії «Беззбройного удару» Merric ефекти «Схоплений» / «Збитий з ніг» ставали «Grappled» / «Prone».
// Babele викликає хук для кожного документа, який має переклад (MappedCompendium.translate → translateDocumentData).
// Переклад SRD, крок 2 (2026-12-11): закляття, класи, таланти й походження SRD теж мають свій переклад (лише назва, де
// англійський текст SRD інший, ніж у книзі; без матеріалів, вимог, поступів). Копії в акторах SRD (dnd5e.actors24: закляття
// монстрів, класи й риси) без хука взяли б саме його — Babele шукає спершу у збірнику джерела — замість повного перекладу
// книги, як досі. Тож той самий механізм: збірник SRD → збірники книги з тим самим _id (перший, де є переклад; «Blessed
// Warrior» / «Druidic Warrior» classes24 у книзі — серед талантів). У збірці без книги хук мовчить — діє переклад SRD.
// Копії в акторах мають інший _id, ніж запис збірника (звірено копією dnd5e.actors24 6.0.5: усі копії з цих збірників).
const SRD_КНИГА = {
  "dnd5e.equipment24": ["dnd-players-handbook.equipment"],
  "dnd5e.spells24": ["dnd-players-handbook.spells"],
  "dnd5e.classes24": ["dnd-players-handbook.classes", "dnd-players-handbook.feats"],
  "dnd5e.feats24": ["dnd-players-handbook.feats"],
  "dnd5e.origins24": ["dnd-players-handbook.origins"]
};
// Здібності монстрів (dnd5e.monsterfeatures24, 2026-12-24) перекладено, але копіям в істотах переклад звідти НЕ дається: там
// загальний текст із заготовками («{розмір} чи менший»), а в істоти під тим самим id джерела — свій. Babele шукає переклад копії
// ще й за самим _id джерела, тож «Хвіст» плащовика (опис — лише кидок і ушкодження) дістав би чуже «збитий з ніг». Свій переклад
// речі істоти — у dnd5e.actors24. Порожній payload — «з цього збірника нічого».
const ЗДІБНОСТІ_МОНСТРІВ = "dnd5e.monsterfeatures24";
// id збірника з метаданих: «dnd5e.equipment24»; немає id — як рахує сам Babele (MappedCompendiums#collectionOf)
const idЗбірника = (м) => м?.id ?? ((м?.packageName && м?.name) ? `${м.packageType === "world" ? "world" : м.packageName}.${м.name}` : null);
Hooks.on("babele.translateDocumentData", (контекст) => {
  try {
    const збірник = idЗбірника(контекст?.metadata ?? контекст?.pack?.metadata);
    if (збірник === ЗДІБНОСТІ_МОНСТРІВ) {
      // копія — та, що має джерело, або чий _id збірникові невідомий: сам _id не ознака, у 1215 речей істот він той самий, що в здібності
      const д = контекст.source;
      if (д?._id && (д._stats?.compendiumSource || !контекст.pack?.translationEntries?.at?.(д._id))) контекст.translated = {};
      return;
    }
    const збірникиКниги = SRD_КНИГА[збірник];
    if (!збірникиКниги) return;
    const джерело = контекст.source;
    if (!джерело?._id || контекст.pack?.translationEntries?.at?.(джерело._id)) return;   // сам запис збірника
    const середовище = (typeof контекст.runtime?.runtime === "function") ? контекст.runtime.runtime() : контекст.runtime;
    const книга = збірникиКниги.map(кол => середовище?.mappedCompendiumFor?.(кол))
      .find(з => з?.hasTranslation?.(джерело, "Item", середовище));
    if (!книга) return;
    const зКниги = книга.translate(джерело, true, середовище);
    if (!зКниги || (typeof зКниги !== "object")) return;
    контекст.translated = foundry.utils.mergeObject(контекст.translated ?? {}, зКниги, { inplace: false });
  } catch (помилка) {
    console.warn("dnd5e-ua | переклад копії предмета SRD з «Книги гравця» не вдався", помилка);
  }
});
