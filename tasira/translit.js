/* نسخة من js/translit.js في كبسة (تحويل الأسماء العربية لإنجليزي) — كسكربت عادي */
(function () {
// Arabic name -> English spelling.
// Common Gulf / Saudi names use the spelling people actually write on passports and
// cups; anything not in the list falls back to a letter-by-letter transliteration.

// first spelling = the default, the rest are offered as alternatives
const NAMES = {
  // ---------- male
  'محمد': ['Mohammed', 'Muhammad', 'Mohamed'], 'أحمد': ['Ahmed', 'Ahmad'], 'احمد': ['Ahmed', 'Ahmad'],
  'محمود': ['Mahmoud'], 'مصطفى': ['Mustafa', 'Mostafa'], 'علي': ['Ali'], 'عمر': ['Omar', 'Umar'],
  'عثمان': ['Othman', 'Uthman'], 'خالد': ['Khalid', 'Khaled'], 'فهد': ['Fahad', 'Fahd'], 'فيصل': ['Faisal', 'Faysal'],
  'سعود': ['Saud'], 'سعد': ['Saad'], 'سلطان': ['Sultan'], 'سلمان': ['Salman'], 'تركي': ['Turki'],
  'بندر': ['Bandar'], 'نايف': ['Naif', 'Nayef'], 'نواف': ['Nawaf'], 'مشعل': ['Mishal', 'Meshal'],
  'متعب': ['Mutaib', 'Miteb'], 'منصور': ['Mansour'], 'ماجد': ['Majed', 'Majid'], 'مازن': ['Mazen'],
  'ناصر': ['Nasser', 'Nasir'], 'نصر': ['Nasr'], 'نبيل': ['Nabil'], 'يوسف': ['Yousef', 'Yusuf'],
  'يعقوب': ['Yaqoub', 'Yacoub'], 'إبراهيم': ['Ibrahim'], 'ابراهيم': ['Ibrahim'], 'إسماعيل': ['Ismail'],
  'اسماعيل': ['Ismail'], 'إسحاق': ['Ishaq'], 'موسى': ['Musa', 'Mousa'], 'عيسى': ['Eisa', 'Issa'],
  'يحيى': ['Yahya'], 'زكريا': ['Zakaria'], 'سليمان': ['Sulaiman', 'Suleiman'], 'داود': ['Dawood'],
  'آدم': ['Adam'], 'ادم': ['Adam'], 'نوح': ['Nooh', 'Noah'], 'إلياس': ['Elias', 'Ilyas'], 'الياس': ['Elias', 'Ilyas'],
  'حمد': ['Hamad'], 'حامد': ['Hamed'], 'حمود': ['Hamoud'], 'حمدان': ['Hamdan'], 'حسن': ['Hassan', 'Hasan'],
  'حسين': ['Hussain', 'Hussein'], 'حسام': ['Hussam', 'Hosam'], 'حازم': ['Hazem'], 'حاتم': ['Hatem'],
  'حمزة': ['Hamza', 'Hamzah'], 'جاسم': ['Jassim', 'Jasem'], 'جابر': ['Jaber'], 'جمال': ['Jamal'],
  'جلال': ['Jalal'], 'جواد': ['Jawad'], 'راشد': ['Rashid', 'Rashed'], 'رائد': ['Raed'], 'رامي': ['Rami'],
  'ريان': ['Rayan', 'Ryan'], 'رياض': ['Riyadh', 'Riyad'], 'زياد': ['Ziyad', 'Ziad'], 'زيد': ['Zaid', 'Zayed'],
  'زايد': ['Zayed'], 'سالم': ['Salem'], 'سامي': ['Sami'], 'سامر': ['Samer'], 'سعيد': ['Saeed', 'Said'],
  'شادي': ['Shadi'], 'صالح': ['Saleh'], 'صلاح': ['Salah'], 'صقر': ['Saqer', 'Saqr'], 'طلال': ['Talal'],
  'طارق': ['Tariq', 'Tarek'], 'طه': ['Taha'], 'عادل': ['Adel'], 'عامر': ['Amer'], 'عبدالله': ['Abdullah', 'Abdallah'],
  'عزيز': ['Aziz'], 'عماد': ['Imad', 'Emad'], 'عمار': ['Ammar'], 'عوض': ['Awad'], 'غازي': ['Ghazi'],
  'غسان': ['Ghassan'], 'فارس': ['Faris', 'Fares'], 'فراس': ['Firas'], 'فواز': ['Fawaz'], 'فؤاد': ['Fouad'],
  'قاسم': ['Qasim', 'Kassem'], 'كريم': ['Kareem', 'Karim'], 'كمال': ['Kamal'], 'لؤي': ['Louay'], 'ليث': ['Laith'],
  'مالك': ['Malik', 'Malek'], 'مبارك': ['Mubarak'], 'مراد': ['Murad'], 'مروان': ['Marwan'], 'مساعد': ['Musaed'],
  'مشاري': ['Mishari'], 'معاذ': ['Muath', 'Moath'], 'مهند': ['Muhannad'], 'مؤيد': ['Muayad'], 'نادر': ['Nader'],
  'نزار': ['Nizar'], 'هادي': ['Hadi'], 'هاني': ['Hani'], 'هشام': ['Hisham'], 'هيثم': ['Haitham'],
  'وائل': ['Wael'], 'وليد': ['Waleed', 'Walid'], 'ياسر': ['Yasser', 'Yasir'], 'ياسين': ['Yaseen', 'Yassin'],
  'يزيد': ['Yazeed', 'Yazid'], 'أنس': ['Anas'], 'انس': ['Anas'], 'أسامة': ['Osama', 'Usama'], 'اسامة': ['Osama'],
  'أيمن': ['Ayman'], 'ايمن': ['Ayman'], 'أمير': ['Ameer', 'Amir'], 'امير': ['Ameer', 'Amir'], 'باسل': ['Basel', 'Basil'],
  'بدر': ['Badr', 'Bader'], 'بسام': ['Bassam'], 'تميم': ['Tamim', 'Tameem'], 'ثامر': ['Thamer'], 'خليل': ['Khalil'],
  'خليفة': ['Khalifa'], 'دحام': ['Daham'], 'ذياب': ['Thiyab'], 'راكان': ['Rakan'], 'ريان': ['Rayan'],
  'سيف': ['Saif', 'Saeef'], 'شهاب': ['Shihab'], 'ضاري': ['Dhari'], 'عبيد': ['Obaid'], 'عساف': ['Assaf'],
  'عناد': ['Enad'], 'غانم': ['Ghanem'], 'فالح': ['Faleh'], 'فرحان': ['Farhan'], 'لافي': ['Lafi'],
  'محسن': ['Mohsen'], 'مشاري': ['Mishari'], 'مطلق': ['Mutlaq'], 'معتز': ['Moataz'], 'نهار': ['Nahar'],
  'هزاع': ['Hazza'], 'وسام': ['Wesam'], 'يامن': ['Yamen'], 'إياد': ['Eyad', 'Iyad'], 'اياد': ['Eyad', 'Iyad'],
  'عزام': ['Azzam'], 'عبود': ['Abboud'], 'حمدي': ['Hamdi'], 'رضا': ['Reda', 'Ridha'], 'شريف': ['Sharif'],
  // ---------- female
  'نورة': ['Noura', 'Norah', 'Nora'], 'نوره': ['Noura', 'Norah'], 'نور': ['Noor', 'Nour'], 'سارة': ['Sara', 'Sarah'],
  'ساره': ['Sara', 'Sarah'], 'فاطمة': ['Fatimah', 'Fatima'], 'فاطمه': ['Fatimah', 'Fatima'], 'عائشة': ['Aisha', 'Aishah'],
  'عايشة': ['Aisha'], 'مريم': ['Maryam', 'Mariam'], 'خديجة': ['Khadija', 'Khadijah'], 'زينب': ['Zainab', 'Zaynab'],
  'ريم': ['Reem', 'Rim'], 'ريما': ['Reema', 'Rima'], 'رهف': ['Rahaf'], 'رغد': ['Raghad'], 'روان': ['Rawan'],
  'رنا': ['Rana'], 'رزان': ['Razan'], 'ريناد': ['Renad', 'Rinad'], 'لمى': ['Lama'], 'لينا': ['Lina', 'Leena'],
  'لين': ['Leen', 'Lin'], 'ليان': ['Layan', 'Lian'], 'ليلى': ['Laila', 'Layla', 'Leila'], 'لولوة': ['Lulwa'],
  'هند': ['Hind'], 'هيا': ['Haya'], 'هيفاء': ['Haifa'], 'هدى': ['Huda', 'Hoda'], 'هالة': ['Hala'], 'هلا': ['Hala'],
  'دانة': ['Dana'], 'دانه': ['Dana'], 'دينا': ['Dina'], 'جود': ['Joud', 'Jood'], 'جنى': ['Jana'], 'جنا': ['Jana'],
  'جواهر': ['Jawaher'], 'جميلة': ['Jamila'], 'جيهان': ['Jihan'], 'حصة': ['Hessa', 'Hissah'], 'حنان': ['Hanan'],
  'حلا': ['Hala'], 'خلود': ['Kholoud', 'Khulood'], 'دلال': ['Dalal'], 'ديما': ['Dima'], 'ذكرى': ['Thikra'],
  'رحاب': ['Rehab'], 'رقية': ['Ruqayya'], 'رنيم': ['Raneem'], 'روز': ['Rose'], 'ريتاج': ['Ritaj'],
  'سلمى': ['Salma'], 'سما': ['Sama'], 'سمر': ['Samar'], 'سلوى': ['Salwa'], 'سعاد': ['Suad'], 'سديم': ['Sadeem'],
  'شهد': ['Shahad'], 'شيماء': ['Shaimaa'], 'شوق': ['Shouq'], 'صفاء': ['Safaa'], 'عبير': ['Abeer'], 'عالية': ['Alia', 'Aliya'],
  'علياء': ['Alyaa'], 'عهود': ['Ohood'], 'غادة': ['Ghada'], 'غدير': ['Ghadeer'], 'غلا': ['Ghala'], 'فرح': ['Farah'],
  'فجر': ['Fajr'], 'كوثر': ['Kawthar'], 'لجين': ['Lujain'], 'لطيفة': ['Latifa'], 'لمار': ['Lamar'], 'مها': ['Maha'],
  'منى': ['Mona', 'Muna'], 'منيرة': ['Munira', 'Moneera'], 'ملك': ['Malak'], 'مرام': ['Maram'], 'ميار': ['Mayar'],
  'ميرا': ['Mira'], 'ميس': ['Mais'], 'ناديا': ['Nadia'], 'نادية': ['Nadia'], 'نجلاء': ['Najla'], 'نوال': ['Nawal'],
  'نوف': ['Nouf'], 'وجد': ['Wajd'], 'وعد': ['Waad'], 'ياسمين': ['Yasmin', 'Yasmeen'], 'يارا': ['Yara'],
  'أمل': ['Amal'], 'امل': ['Amal'], 'أسماء': ['Asma'], 'اسماء': ['Asma'], 'أريج': ['Areej'], 'اريج': ['Areej'],
  'آمنة': ['Amna', 'Amina'], 'امنة': ['Amna'], 'آية': ['Aya'], 'اية': ['Aya'], 'إيمان': ['Eman', 'Iman'],
  'ايمان': ['Eman', 'Iman'], 'بشرى': ['Bushra'], 'بسمة': ['Basma'], 'تالا': ['Tala'], 'تالين': ['Taleen'],
  'تسنيم': ['Tasneem'], 'جوري': ['Jouri', 'Joury'], 'حور': ['Hoor'], 'رتاج': ['Retaj'], 'سيرين': ['Sereen'],
  'شادن': ['Shaden'], 'ضحى': ['Duha'], 'عفاف': ['Afaf'], 'غيداء': ['Ghaida'], 'لارا': ['Lara'], 'هاجر': ['Hajar', 'Hagar'],
  'هتان': ['Hattan'], 'وفاء': ['Wafaa'], 'ود': ['Wed', 'Wid'], 'ألين': ['Aleen'],
};

// family / tribe names, written the usual way
const FAMILY = {
  'العتيبي': ['Al-Otaibi', 'Alotaibi'], 'الشمري': ['Al-Shammari', 'Alshammari'], 'القحطاني': ['Al-Qahtani', 'Alqahtani'],
  'الدوسري': ['Al-Dosari', 'Aldosari'], 'الغامدي': ['Al-Ghamdi', 'Alghamdi'], 'الزهراني': ['Al-Zahrani', 'Alzahrani'],
  'العنزي': ['Al-Anazi', 'Alanazi'], 'المطيري': ['Al-Mutairi', 'Almutairi'], 'الحربي': ['Al-Harbi', 'Alharbi'],
  'السبيعي': ['Al-Subaie', 'Alsubaie'], 'الشهري': ['Al-Shehri', 'Alshehri'], 'العمري': ['Al-Amri', 'Alamri'],
  'التميمي': ['Al-Tamimi', 'Altamimi'], 'الرشيدي': ['Al-Rashidi', 'Alrashidi'], 'البقمي': ['Al-Buqami', 'Albuqami'],
  'الجهني': ['Al-Juhani', 'Aljuhani'], 'الخالدي': ['Al-Khalidi', 'Alkhalidi'], 'السهلي': ['Al-Sahli', 'Alsahli'],
  'الهاجري': ['Al-Hajri', 'Alhajri'], 'اليامي': ['Al-Yami', 'Alyami'], 'العجمي': ['Al-Ajmi', 'Alajmi'],
  'المالكي': ['Al-Maliki', 'Almaliki'], 'العسيري': ['Al-Asiri', 'Alasiri'], 'الشهراني': ['Al-Shahrani', 'Alshahrani'],
  'القرني': ['Al-Qarni', 'Alqarni'], 'البلوي': ['Al-Balawi', 'Albalawi'], 'الحارثي': ['Al-Harthi', 'Alharthi'],
  'الثبيتي': ['Al-Thubaiti', 'Althubaiti'], 'السلمي': ['Al-Sulami', 'Alsulami'], 'الأحمدي': ['Al-Ahmadi', 'Alahmadi'],
  'الاحمدي': ['Al-Ahmadi', 'Alahmadi'], 'الفيفي': ['Al-Faifi', 'Alfaifi'], 'الصاعدي': ['Al-Saadi', 'Alsaadi'],
  'الرويلي': ['Al-Ruwaili', 'Alruwaili'], 'الظفيري': ['Al-Dhafiri', 'Aldhafiri'], 'الشهراني ': ['Al-Shahrani'],
  'المري': ['Al-Marri', 'Almarri'], 'الكعبي': ['Al-Kaabi', 'Alkaabi'], 'النعيمي': ['Al-Nuaimi', 'Alnuaimi'],
  'الهاشمي': ['Al-Hashimi', 'Alhashimi'], 'الأنصاري': ['Al-Ansari', 'Alansari'], 'الانصاري': ['Al-Ansari', 'Alansari'],
  'القرشي': ['Al-Qurashi', 'Alqurashi'], 'الشريف': ['Al-Sharif', 'Alsharif'], 'الحسيني': ['Al-Husseini', 'Alhusseini'],
};

// second part of "عبد ..." names
const ABD = {
  'الله': 'Abdullah', 'الرحمن': 'Abdulrahman', 'العزيز': 'Abdulaziz', 'الرحيم': 'Abdulrahim', 'الكريم': 'Abdulkareem',
  'الملك': 'Abdulmalik', 'المجيد': 'Abdulmajeed', 'المحسن': 'Abdulmohsen', 'اللطيف': 'Abdullatif', 'الإله': 'Abdulelah',
  'الاله': 'Abdulelah', 'الهادي': 'Abdulhadi', 'السلام': 'Abdulsalam', 'الحميد': 'Abdulhameed', 'الوهاب': 'Abdulwahab',
  'الخالق': 'Abdulkhaliq', 'الرزاق': 'Abdulrazzaq', 'الناصر': 'Abdulnasser', 'المنعم': 'Abdulmonem', 'الجبار': 'Abduljabbar',
};

// letter-by-letter fallback (no short vowels in Arabic, so this is only a best guess)
const LETTERS = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ء': '', 'ؤ': 'u', 'ئ': 'e', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j',
  'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'dh',
  'ط': 't', 'ظ': 'dh', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'ة': 'a', 'و': 'o', 'ي': 'i', 'ى': 'a', 'ـ': '',
};
const CONS = /[بتثجحخدذرزسشصضطظغفقكلمنهع]/;

function guess(word) {
  const ch = [...word];
  let out = '';
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], next = ch[i + 1], prev = ch[i - 1];
    let s = LETTERS[c] ?? c;
    if (c === 'و') s = i === 0 ? 'w' : (next && !CONS.test(next) ? 'w' : 'ou');
    if (c === 'ي') s = i === 0 ? 'y' : !next ? 'i' : (!CONS.test(next) ? 'y' : 'ee');
    if (c === 'ّ') { out += out.slice(-1); continue; }
    // add a short "a" between two consonants so the result can be read
    if (prev && CONS.test(prev) && CONS.test(c) && i > 0 && !/[aeiou]$/.test(out)) out += 'a';
    out += s;
  }
  out = out.replace(/aa+/g, 'a').replace(/([^aeiou])h$/, '$1ah');
  return out.charAt(0).toUpperCase() + out.slice(1);
}

const clean = (w) => w.replace(/[ً-ْـ]/g, ''); // strip harakat and tatweel

// one word -> [default, ...alternatives]
function spellWord(word) {
  const w = clean(word);
  if (!w) return [''];
  if (NAMES[w]) return NAMES[w];
  if (FAMILY[w]) return FAMILY[w];
  // without "ال" prefix, as a family name: الشمري -> Al-Shammari
  if (w.startsWith('ال') && w.length > 3) {
    const rest = w.slice(2);
    const base = NAMES[rest] ? NAMES[rest][0] : guess(rest);
    return ['Al-' + base, 'Al' + base.toLowerCase()];
  }
  // ends in ة/ه variants
  if (/ه$/.test(w) && NAMES[w.slice(0, -1) + 'ة']) return NAMES[w.slice(0, -1) + 'ة'];
  return [guess(w)];
}

// whole text -> { text, words: [{ ar, options, pick }], lines: [[word index | literal]] }
// (keeps "عبد X" together as one name)
function toEnglish(text) {
  const lines = text.split('\n');
  const words = [];
  const outLines = lines.map(line => {
    const parts = line.trim().split(/\s+/).filter(Boolean);
    const res = [];
    for (let i = 0; i < parts.length; i++) {
      const p = clean(parts[i]);
      if (!/[؀-ۿ]/.test(p)) { res.push(parts[i]); continue; }
      if ((p === 'عبد' || p === 'عبـد') && parts[i + 1] && ABD[clean(parts[i + 1])]) {
        const name = ABD[clean(parts[i + 1])];
        words.push({ ar: parts[i] + ' ' + parts[i + 1], options: [name, name.replace(/^Abdul/, 'Abdel')] });
        res.push(words.length - 1); i++; continue;
      }
      if (p.startsWith('عبد') && ABD[p.slice(3)]) {
        const name = ABD[p.slice(3)];
        words.push({ ar: parts[i], options: [name, name.replace(/^Abdul/, 'Abdel')] });
        res.push(words.length - 1); continue;
      }
      const options = spellWord(p);
      words.push({ ar: parts[i], options });
      res.push(words.length - 1);
    }
    return res;
  });
  for (const w of words) w.pick = w.options[0];
  const english = outLines.map(l => l.map(t => (typeof t === 'number' ? words[t].pick : t)).join(' ')).join('\n');
  return { text: english, words, lines: outLines };
}

window.Translit = { toEnglish, spellWord };
})();
