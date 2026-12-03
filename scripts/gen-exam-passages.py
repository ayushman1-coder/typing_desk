#!/usr/bin/env python3
"""Build 30 English + 30 Hindi exam-style passages with KD / word tags."""

from __future__ import annotations

import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/data/examPassages.ts"

EN_TOPICS = [
    ("en-om-dest", "DEST skill-test circular", "Staff Selection Commission", "Data Entry Skill Test", "CGL"),
    ("en-pm-kisan", "PM-KISAN instalment note", "Ministry of Agriculture", "PM-KISAN", "farmers"),
    ("en-ayushman", "Ayushman Bharat advisory", "Ministry of Health", "Ayushman Bharat", "hospitals"),
    ("en-digital", "Digital India dashboard", "MeitY", "Digital India", "service centres"),
    ("en-rail", "Railway recruitment excerpt", "Railway Board", "RRB NTPC", "zones"),
    ("en-census", "Census tabulation note", "Office of the Registrar General", "Census of India", "enumeration"),
    ("en-ujjwala", "Ujjwala connection report", "Ministry of Petroleum", "Ujjwala 2.0", "LPG"),
    ("en-nrega", "MGNREGA muster roll", "Ministry of Rural Development", "MGNREGA", "gram panchayats"),
    ("en-swachh", "Swachh Bharat progress", "Department of Drinking Water", "Swachh Bharat Mission", "toilets"),
    ("en-gst", "GST Council summary", "Department of Revenue", "GST Council", "slabs"),
    ("en-rbi", "Monetary policy excerpt", "Reserve Bank of India", "MPC", "repo rate"),
    ("en-sc", "Supreme Court circular", "Supreme Court of India", "e-filing", "advocates"),
    ("en-hc", "High Court recruitment", "High Court of Judicature", "Junior Clerk", "typing test"),
    ("en-cpct", "CPCT lab instructions", "MAP_IT", "CPCT", "Remington Gail"),
    ("en-chsl", "CHSL scheme of exam", "Staff Selection Commission", "CHSL", "LDC/JSA"),
    ("en-skill", "Skill India circular", "MSDE", "Skill India", "ITI"),
    ("en-jal", "Jal Jeevan Mission", "Department of Water", "Jal Jeevan Mission", "household tap"),
    ("en-nep", "National Education Policy", "Ministry of Education", "NEP 2020", "schools"),
    ("en-make", "Make in India brief", "DPIIT", "Make in India", "manufacturing"),
    ("en-startup", "Startup India note", "DPIIT", "Startup India", "DPIIT recognition"),
    ("en-pmay", "PMAY urban progress", "Ministry of Housing", "PMAY-U", "houses"),
    ("en-beti", "Beti Bachao advisory", "MWCD", "Beti Bachao Beti Padhao", "districts"),
    ("en-poshan", "POSHAN Abhiyaan", "MWCD", "POSHAN 2.0", "anganwadi"),
    ("en-eoffice", "e-Office memorandum", "DARPG", "e-Office", "files"),
    ("en-rti", "RTI quarterly return", "DoPT", "RTI Act 2005", "CPIOs"),
    ("en-ol", "Official Language order", "Department of Official Language", "OL Act 1963", "Hindi"),
    ("en-eci", "Election Commission note", "Election Commission of India", "ECI", "rolls"),
    ("en-niti", "NITI Aayog working paper", "NITI Aayog", "SDG India Index", "States"),
    ("en-fs", "Forest Survey excerpt", "Forest Survey of India", "ISFR", "forest cover"),
    ("en-eco", "Economic Survey paragraph", "Ministry of Finance", "Economic Survey", "GDP"),
]

HI_TOPICS = [
    ("hi-om-dest", "DEST कौशल परीक्षा परिपत्र", "कर्मचारी चयन आयोग", "डाटा एंट्री कौशल परीक्षा", "सीजीएल"),
    ("hi-pm-kisan", "पीएम-किसान किस्त", "कृषि मंत्रालय", "पीएम-किसान", "किसान"),
    ("hi-ayushman", "आयुष्मान भारत", "स्वास्थ्य मंत्रालय", "आयुष्मान भारत", "अस्पताल"),
    ("hi-digital", "डिजिटल इंडिया", "इलेक्ट्रॉनिकी मंत्रालय", "डिजिटल इंडिया", "सेवा केंद्र"),
    ("hi-rail", "रेल भर्ती अंश", "रेलवे बोर्ड", "आरआरबी", "मंडल"),
    ("hi-census", "जनगणना टिप्पणी", "महानिर्बंधक कार्यालय", "भारत की जनगणना", "गणना"),
    ("hi-ujjwala", "उज्ज्वला रिपोर्ट", "पेट्रोलियम मंत्रालय", "उज्ज्वला 2.0", "एलपीजी"),
    ("hi-nrega", "मनरेगा मस्टर", "ग्रामीण विकास मंत्रालय", "मनरेगा", "ग्राम पंचायत"),
    ("hi-swachh", "स्वच्छ भारत", "पेयजल विभाग", "स्वच्छ भारत मिशन", "शौचालय"),
    ("hi-gst", "जीएसटी परिषद", "राजस्व विभाग", "जीएसटी परिषद", "स्लैब"),
    ("hi-rbi", "मौद्रिक नीति", "भारतीय रिजर्व बैंक", "मौद्रिक नीति समिति", "रेपो दर"),
    ("hi-sc", "उच्चतम न्यायालय परिपत्र", "भारत का उच्चतम न्यायालय", "ई-फाइलिंग", "अधिवक्ता"),
    ("hi-hc", "उच्च न्यायालय भर्ती", "उच्च न्यायालय", "कनिष्ठ लिपिक", "टाइपिंग परीक्षा"),
    ("hi-cpct", "सीपीसीटी प्रयोगशाला", "मैप-आईटी", "सीपीसीटी", "रेमिंगटन गेल"),
    ("hi-chsl", "सीएचएसएल योजना", "कर्मचारी चयन आयोग", "सीएचएसएल", "एलडीसी"),
    ("hi-skill", "कौशल भारत", "कौशल मंत्रालय", "कौशल भारत", "आईटीआई"),
    ("hi-jal", "जल जीवन मिशन", "जल विभाग", "जल जीवन मिशन", "नल"),
    ("hi-nep", "राष्ट्रीय शिक्षा नीति", "शिक्षा मंत्रालय", "एनईपी 2020", "विद्यालय"),
    ("hi-make", "मेक इन इंडिया", "डीपीआईआईटी", "मेक इन इंडिया", "विनिर्माण"),
    ("hi-startup", "स्टार्टअप इंडिया", "डीपीआईआईटी", "स्टार्टअप इंडिया", "मान्यता"),
    ("hi-pmay", "प्रधानमंत्री आवास", "आवास मंत्रालय", "पीएमएवाई", "मकान"),
    ("hi-beti", "बेटी बचाओ", "महिला एवं बाल विकास", "बेटी बचाओ बेटी पढ़ाओ", "जिला"),
    ("hi-poshan", "पोषण अभियान", "महिला एवं बाल विकास", "पोषण 2.0", "आंगनवाड़ी"),
    ("hi-eoffice", "ई-ऑफिस ज्ञापन", "प्रशासनिक सुधार", "ई-ऑफिस", "फाइल"),
    ("hi-rti", "सूचना का अधिकार", "कार्मिक विभाग", "आरटीआई अधिनियम 2005", "जन सूचना अधिकारी"),
    ("hi-ol", "राजभाषा आदेश", "राजभाषा विभाग", "राजभाषा अधिनियम 1963", "हिंदी"),
    ("hi-eci", "निर्वाचन आयोग", "भारत निर्वाचन आयोग", "मतदाता सूची", "नामावली"),
    ("hi-niti", "नीति आयोग पत्र", "नीति आयोग", "एसडीजी सूचकांक", "राज्य"),
    ("hi-fs", "वन सर्वेक्षण", "भारतीय वन सर्वेक्षण", "आईएसएफआर", "वन क्षेत्र"),
    ("hi-eco", "आर्थिक सर्वेक्षण", "वित्त मंत्रालय", "आर्थिक सर्वेक्षण", "सकल घरेलू उत्पाद"),
]


def kd(text: str) -> int:
    return len(text)


def words(text: str) -> int:
    return len(re.findall(r"\S+", text))


def en_passage(i: int, tid: str, title: str, org: str, scheme: str, noun: str) -> str:
    n = 1200 + i * 37
    pct = 12 + (i % 17)
    date = f"{(i % 28) + 1:02d}.{(i % 12) + 1:02d}.202{4 + (i % 3)}"
    date2 = f"{(i % 27) + 1:02d}.{(i % 11) + 1:02d}.202{4 + ((i + 1) % 3)}"
    fy = f"202{4 + (i % 2)}-{5 + (i % 2)}"
    rs = 250 + i * 13
    hours = f"{9 + (i % 8):02d}:{(i * 7) % 60:02d}"
    state = [
        "Madhya Pradesh", "Uttar Pradesh", "Bihar", "Rajasthan", "Maharashtra",
        "West Bengal", "Karnataka", "Odisha", "Gujarat", "Assam",
    ][i % 10]
    dist = [
        "Bhopal", "Lucknow", "Patna", "Jaipur", "Nagpur",
        "Howrah", "Mysuru", "Cuttack", "Vadodara", "Dibrugarh",
    ][i % 10]
    officer = [
        "Shri A. K. Mehta", "Smt. R. Iyer", "Shri P. N. Sharma", "Smt. K. Bansal",
        "Shri F. Rahman", "Smt. L. Kaur", "Shri D. Nair", "Smt. M. Das",
        "Shri S. Reddy", "Smt. N. Joshi",
    ][i % 10]
    para = 3 + (i % 9)
    sc = 18 + i
    st = 9 + (i % 20)
    tot = 140 + i * 5
    p1 = (
        f"OFFICE MEMORANDUM No. {tid.upper()}/{n} dated {date}. The {org} hereby notifies "
        f"that under the {scheme} programme a provision of Rs. {rs} crore has been made for "
        f"the financial year {fy}. As per paragraph {para} of the guidelines issued on {date2}, "
        f"{pct}% of the allocation shall be released to {state} by {date}. District {dist} "
        f"reported {tot} {noun}, of whom {sc} belonged to Scheduled Castes and {st} to "
        f"Scheduled Tribes. The competent authority, {officer}, directed that the report be "
        f"submitted before {hours} hours. Candidates must type figures such as {n}, {pct}% "
        f"and dates such as {date} exactly as printed, including the hyphen in long-term and "
        f"the apostrophe in the Commission's order."
    )
    p2 = (
        f"A well-known instruction is that the passage will not be rearranged into simpler "
        f"English. Proper nouns - {dist}, {state}, {officer} - keep their capitals. Numbers "
        f"return without warning: {tot}, {sc}, {st}, 3.14, 100 and 42. The Board asked, "
        f"\"Is this your own work?\" and the clerk answered, \"Yes - every line.\" Smith & Co. "
        f"appear on the letterhead beside Room {40 + i}. Accuracy held for the whole window "
        f"is the only number this examination respects. If a word looks odd, it is odd on "
        f"purpose. Type the ampersand, the hyphen, the question mark and the exclamation "
        f"exactly: Ready? Proceed! Do not drop a digit because the clock is moving."
    )
    p3 = (
        f"Further, {scheme} guidelines require that {noun} lists be uploaded on the portal "
        f"within 15 working days. Failure to quote OM No. {tid.upper()}/{n} shall render the "
        f"claim incomplete. The {org} may recover {pct}% of the advance if utilisation "
        f"certificates are not filed by {date2}. Candidates sitting the typing test should "
        f"treat every comma as load-bearing. Book-style density means fewer visual gaps. "
        f"Keep typing when the paragraph scrolls; the caret will follow. Net speed is counted "
        f"from correct strokes only, so a hurried miss never looks like honest speed. "
        f"Check the official notification for the year, because error limits change."
    )
    return f"{p1} {p2} {p3}"


def hi_passage(i: int, tid: str, title: str, org: str, scheme: str, noun: str) -> str:
    n = 1500 + i * 41
    pct = 11 + (i % 15)
    date = f"{(i % 28) + 1:02d}.{(i % 12) + 1:02d}.202{4 + (i % 3)}"
    date2 = f"{(i % 26) + 1:02d}.{(i % 11) + 1:02d}.202{4 + ((i + 1) % 3)}"
    fy = f"202{4 + (i % 2)}-{5 + (i % 2)}"
    rs = 180 + i * 11
    hours = f"{10 + (i % 7):02d}:{(i * 11) % 60:02d}"
    state = [
        "मध्य प्रदेश", "उत्तर प्रदेश", "बिहार", "राजस्थान", "महाराष्ट्र",
        "पश्चिम बंगाल", "कर्नाटक", "ओडिशा", "गुजरात", "असम",
    ][i % 10]
    dist = [
        "भोपाल", "लखनऊ", "पटना", "जयपुर", "नागपुर",
        "हावड़ा", "मैसूरु", "कटक", "वडोदरा", "डिब्रूगढ़",
    ][i % 10]
    officer = [
        "श्री ए. के. मेहता", "श्रीमती आर. अय्यर", "श्री पी. एन. शर्मा", "श्रीमती के. बंसल",
        "श्री एफ. रहमान", "श्रीमती एल. कौर", "श्री डी. नायर", "श्रीमती एम. दास",
        "श्री एस. रेड्डी", "श्रीमती एन. जोशी",
    ][i % 10]
    para = 2 + (i % 8)
    sc = 21 + i
    st = 8 + (i % 18)
    tot = 160 + i * 4
    p1 = (
        f"कार्यालय ज्ञापन संख्या {tid.upper()}/{n} दिनांक {date}। {org} एतद्द्वारा सूचित करता है "
        f"कि {scheme} के अंतर्गत वित्तीय वर्ष {fy} के लिए {rs} करोड़ रुपये का प्रावधान किया गया है। "
        f"{date2} को जारी दिशानिर्देशों के पैरा {para} के अनुसार {pct}% राशि {state} को {date} तक "
        f"मुक्त की जाएगी। जिला {dist} से {tot} {noun} दर्ज हुए, जिनमें {sc} अनुसूचित जाति तथा {st} "
        f"अनुसूचित जनजाति के थे। सक्षम अधिकारी {officer} ने निर्देश दिया कि रिपोर्ट {hours} बजे से "
        f"पहले प्रस्तुत हो। अभ्यर्थी {n}, {pct}% और {date} जैसी संख्याओं को ज्यों का त्यों लिखें।"
    )
    p2 = (
        f"एक सुज्ञात निर्देश यह है कि अनुच्छेद को सरल हिंदी में नहीं बदला जाएगा। व्यक्तिवाचक संज्ञाएँ - "
        f"{dist}, {state}, {officer} - बड़े अक्षर या मात्रा सहित वैसी ही रहें। संख्याएँ बिना चेतावनी के "
        f"लौटती हैं: {tot}, {sc}, {st}, 3.14, 100 और 42। बोर्ड ने पूछा, \"क्या यह आपका अपना कार्य है?\" "
        f"और लिपिक ने कहा, \"हाँ - प्रत्येक पंक्ति।\" कमरा {40 + i} के साथ पत्रशीर्ष पर योजक और "
        f"उद्धरण चिह्न भी छपे हैं। पूरी अवधि तक शुद्धता ही इस परीक्षा का आदर है। यदि कोई शब्द अटपटा "
        f"लगे, तो वह जानबूझकर है। प्रश्नवाचक और विस्मयादिबोधक चिह्न यथावत लिखें: तैयार? आगे बढ़ें!"
    )
    p3 = (
        f"आगे, {scheme} के नियम कहते हैं कि {noun} की सूची 15 कार्य दिवसों में पोर्टल पर चढ़े। "
        f"ज्ञापन संख्या {tid.upper()}/{n} का उल्लेख न करने पर दावा अधूरा माना जाएगा। यदि उपयोगिता "
        f"प्रमाण पत्र {date2} तक न आए तो {org} अग्रिम का {pct}% वसूल सकता है। टाइपिंग परीक्षा में "
        f"प्रत्येक अल्पविराम भारवान है। पुस्तक जैसी घनता का अर्थ है कम खाली स्थान। जब अनुच्छेद "
        f"स्क्रॉल हो, तब भी लिखते रहें। नेट गति केवल सही स्ट्रोक से गिनी जाती है। वर्ष की आधिकारिक "
        f"अधिसूचना अवश्य देखें, क्योंकि त्रुटि सीमा बदलती है।"
    )
    return f"{p1} {p2} {p3}"


def ts_item(p: dict) -> str:
    return (
        "  {\n"
        f"    id: {json.dumps(p['id'])},\n"
        f"    title: {json.dumps(p['title'], ensure_ascii=False)},\n"
        f"    lang: {json.dumps(p['lang'])},\n"
        f"    text: {json.dumps(p['text'], ensure_ascii=False)},\n"
        f"    wordCount: {p['wordCount']},\n"
        f"    keyDepressions: {p['keyDepressions']},\n"
        "  }"
    )


def main() -> None:
    en = []
    for i, (tid, title, org, scheme, noun) in enumerate(EN_TOPICS):
        text = en_passage(i, tid, title, org, scheme, noun)
        en.append(
            {
                "id": tid,
                "title": title,
                "lang": "english",
                "text": text,
                "wordCount": words(text),
                "keyDepressions": kd(text),
            }
        )
    hi = []
    for i, (tid, title, org, scheme, noun) in enumerate(HI_TOPICS):
        text = hi_passage(i, tid, title, org, scheme, noun)
        hi.append(
            {
                "id": tid,
                "title": title,
                "lang": "hindi",
                "text": text,
                "wordCount": words(text),
                "keyDepressions": kd(text),
            }
        )
    body = []
    body.append("/** Exam-style passage bank. Generated by scripts/gen-exam-passages.py */")
    body.append("")
    body.append("export type BankPassage = {")
    body.append("  id: string")
    body.append("  title: string")
    body.append("  lang: 'english' | 'hindi'")
    body.append("  text: string")
    body.append("  wordCount: number")
    body.append("  keyDepressions: number")
    body.append("}")
    body.append("")
    body.append("export const ENGLISH_PASSAGES: BankPassage[] = [")
    body.append(",\n".join(ts_item(p) for p in en))
    body.append("]")
    body.append("")
    body.append("export const HINDI_PASSAGES: BankPassage[] = [")
    body.append(",\n".join(ts_item(p) for p in hi))
    body.append("]")
    body.append(
        """
export function allPassages(lang: 'english' | 'hindi'): BankPassage[] {
  return lang === 'hindi' ? HINDI_PASSAGES : ENGLISH_PASSAGES
}

export function pickPassage(lang: 'english' | 'hindi', index: number): BankPassage {
  const bank = allPassages(lang)
  const i = ((index % bank.length) + bank.length) % bank.length
  return bank[i]
}

/** Stitch bank passages until the target key-depression or word count is met. */
export function buildBankText(
  lang: 'english' | 'hindi',
  startIndex: number,
  opts: { targetKeyDepressions?: number; targetWords?: number },
): { text: string; source: string; wordCount: number; keyDepressions: number } {
  const bank = allPassages(lang)
  const wantKd = opts.targetKeyDepressions && opts.targetKeyDepressions > 0 ? opts.targetKeyDepressions : 0
  const wantWords = opts.targetWords && opts.targetWords > 0 ? opts.targetWords : 0
  const chunks: string[] = []
  const titles: string[] = []
  let i = ((startIndex % bank.length) + bank.length) % bank.length
  let guard = 0
  while (guard < 60) {
    const p = bank[i % bank.length]
    if (!titles.includes(p.title)) titles.push(p.title)
    chunks.push(p.text)
    const text = chunks.join(' ')
    const wc = text.split(/\\s+/).filter(Boolean).length
    const kd = Array.from(text).length
    if ((wantKd > 0 && kd >= wantKd) || (wantKd === 0 && wantWords > 0 && wc >= wantWords) || (wantKd === 0 && wantWords === 0 && chunks.length >= 1)) {
      let out = text
      if (wantKd > 0 && kd > wantKd + 80) {
        const chars = Array.from(text)
        out = chars.slice(0, wantKd).join('')
        const lastSpace = out.lastIndexOf(' ')
        if (lastSpace > wantKd * 0.7) out = out.slice(0, lastSpace)
      } else if (wantWords > 0 && wc > wantWords) {
        out = text.split(/\\s+/).filter(Boolean).slice(0, wantWords).join(' ')
      }
      const source = titles.length <= 1 ? titles[0] ?? 'Exam' : `${titles[0]} +${titles.length - 1} more`
      return {
        text: out,
        source,
        wordCount: out.split(/\\s+/).filter(Boolean).length,
        keyDepressions: Array.from(out).length,
      }
    }
    i += 1
    guard += 1
  }
  const text = chunks.join(' ')
  return {
    text,
    source: titles[0] ?? 'Exam',
    wordCount: text.split(/\\s+/).filter(Boolean).length,
    keyDepressions: Array.from(text).length,
  }
}
""".rstrip()
    )
    OUT.write_text("\n".join(body) + "\n", encoding="utf-8")
    print(f"EN {len(en)} avg words {sum(p['wordCount'] for p in en)//len(en)} avg kd {sum(p['keyDepressions'] for p in en)//len(en)}")
    print(f"HI {len(hi)} avg words {sum(p['wordCount'] for p in hi)//len(hi)} avg kd {sum(p['keyDepressions'] for p in hi)//len(hi)}")
    print("wrote", OUT)


if __name__ == "__main__":
    main()
