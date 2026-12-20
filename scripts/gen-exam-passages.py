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


EN_FORMS = [
    (
        "OFFICE MEMORANDUM No. F.{n}/2024-Admn. dated {date}. The undersigned is directed "
        "to refer to the {org} communication on {scheme} and to say that a review of the "
        "pending {noun} files in {dist}, {state}, has been completed. Of the {tot} cases "
        "examined, {sc} were found incomplete and {st} were returned for want of supporting "
        "papers. {officer} has directed that every file shall carry the file number, the "
        "date of receipt and the name of the dealing hand before it is submitted. The "
        "consolidated statement, in the enclosed format, may be sent to this office by "
        "{date2}, positively before {hours} hours. Section officers will ensure that notes "
        "are signed and dated, and that correspondence received from other offices is placed "
        "on the relevant file and not kept loose. Files that have been closed should be "
        "recorded and sent to the record room after the action is complete. A report on the "
        "action taken may be forwarded within fifteen days from the date of issue of this "
        "memorandum. The expenditure of Rs. {rs} lakh sanctioned for {scheme} during {fy} "
        "shall be booked under the same head, and any unspent balance shall be surrendered "
        "before the close of the financial year. This issues with the approval of the "
        "competent authority."
    ),
    (
        "CIRCULAR No. {n}/Estt./{fy} dated {date}. All Heads of Offices under the {org} are "
        "informed that the schedule for {scheme} has been revised with effect from {date2}. "
        "Applications received after {hours} hours on the closing date will not be "
        "considered. In {dist}, {state}, {tot} {noun} were inspected during the last "
        "quarter; {sc} met the prescribed standard and {st} required a second visit. "
        "Inspecting officers shall upload the tour notes on the portal within seven working "
        "days and quote this circular number on every forwarding letter. {officer} will "
        "chair the review meeting and the minutes shall be circulated to the field offices. "
        "Staff dealing with public grievances must acknowledge each petition on the day it "
        "is received and dispose of it within the time limit already prescribed. Where a "
        "reply cannot be given in that period, an interim reply stating the reasons for "
        "delay shall be issued. The regional offices may seek clarification from the "
        "administration branch if any instruction in this circular is not clear. A copy of "
        "this circular may also be displayed on the office notice board for the information "
        "of all concerned."
    ),
    (
        "The meeting of the review committee on {scheme} was held on {date} at {hours} hours "
        "in Room {room}, under the chairmanship of {officer}. Representatives of the {org} "
        "and of the field offices in {dist}, {state}, attended. The committee noted that "
        "{tot} {noun} had been reported up to the previous month, against a target of "
        "{target}. It was decided that the shortfall of {sc} units would be covered by "
        "{date2}, and that a fortnightly statement would be sent by electronic mail. The "
        "chair directed that figures already published shall not be revised without a "
        "written explanation, and that the statement for {fy} shall show both the physical "
        "and the financial progress. An allocation of Rs. {rs} crore was noted for the "
        "current year, of which {pct} per cent has been released so far. Members requested "
        "that the next meeting be fixed after the district reports are received. The "
        "meeting ended with a vote of thanks to the chair. These minutes are issued for "
        "information and necessary action by all the offices concerned, and a copy may be "
        "placed on the relevant file under the reference number {n}."
    ),
    (
        "Subject: Forwarding of the quarterly return on {scheme} for the quarter ending "
        "{date}. Sir, I am directed to forward the quarterly return received from the "
        "office at {dist}, {state}, and to request that the figures be checked against the "
        "records maintained by the {org}. The return shows {tot} {noun}, including {sc} "
        "cases carried forward from the previous quarter and {st} cases closed during the "
        "quarter. The undersigned has been asked by {officer} to point out that the "
        "utilisation certificate for the grant of Rs. {rs} lakh has not yet been received, "
        "although the due date was {date2}. You are requested to send the certificate, "
        "duly signed, so that it reaches this office before {hours} hours on the date "
        "mentioned above. If any entry in the return is found incorrect, the corrected "
        "page may be sent separately with a brief note explaining the change. The file "
        "number {n} may be quoted in all further correspondence on this subject. This "
        "letter is issued with the approval of the competent authority and may be treated "
        "as urgent. A copy is endorsed to the accounts section for information and for "
        "watching the receipt of the utilisation certificate."
    ),
]


def en_passage(i: int, tid: str, title: str, org: str, scheme: str, noun: str) -> str:
    n = 1200 + i * 37
    pct = 12 + (i % 17)
    day = (i % 24) + 1
    month = (i % 11) + 1
    year = 2025 + (i % 2)
    date = f"{day:02d}.{month:02d}.{year}"
    date2 = f"{min(day + 4, 28):02d}.{month + 1:02d}.{year}"
    fy_year = 2024 + (i % 2)
    fy = f"{fy_year}-{str(fy_year + 1)[-2:]}"
    rs = 18 + i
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
    sc = 18 + i
    st = 9 + (i % 20)
    tot = 140 + i * 5
    form = EN_FORMS[i % len(EN_FORMS)]
    body = form.format(
        n=n,
        date=date,
        date2=date2,
        org=org,
        scheme=scheme,
        noun=noun,
        dist=dist,
        state=state,
        tot=tot,
        sc=sc,
        st=st,
        officer=officer,
        hours=hours,
        rs=rs,
        fy=fy,
        room=20 + (i % 15),
        target=tot + 25,
        pct=pct,
        title=title,
        tid=tid,
    )
    tail = (
        f" The dealing hand shall enter every figure exactly as printed and shall not round off any amount. "
        f"{officer} has directed that the compliance note quote reference {n} and reach this office by {date2}, "
        f"before {hours} hours. A copy of the note shall be placed on the file and a second copy sent to the "
        f"accounts branch the same day. Pending receipts may be listed in the margin, but the main statement "
        f"must stay clean and in the same order as the register. If a paper is missing, the fact shall be written "
        f"in one line and the file shall not be held back for more than two working days. Staff on duty after "
        f"{hours} hours will keep the dak register open until the last receipt is entered. The regional office "
        f"at {dist} will confirm receipt by return post and will quote the same file number in that reply. "
        f"The officer in charge will initial the last page after the entries are checked against the register, "
        f"and the checked copy will be kept with the quarterly file."
    )
    return body + tail


HI_FORMS = [
    (
        "कार्यालय ज्ञापन संख्या एफ-{n}/2024-प्रशा. दिनांक {date}। अधोहस्ताक्षरी को {org} के "
        "{scheme} संबंधी पत्र का संदर्भ लेने और यह कहने का निदेश हुआ है कि {dist}, {state} में "
        "लंबित {noun} की फाइलों की समीक्षा पूरी कर ली गई है। जाँचे गए {tot} मामलों में से {sc} "
        "अधूरे पाए गए और {st} सहायक कागजात न होने के कारण लौटा दिए गए। {officer} ने निदेश दिया "
        "है कि प्रस्तुत करने से पहले प्रत्येक फाइल पर फाइल संख्या, प्राप्ति की तिथि और संबंधित "
        "कर्मचारी का नाम अंकित हो। समेकित विवरण निर्धारित प्रपत्र में {date2} तक, {hours} बजे से "
        "पहले, इस कार्यालय को भेजा जाए। अनुभाग अधिकारी यह सुनिश्चित करेंगे कि टिप्पणियों पर "
        "हस्ताक्षर और दिनांक हों तथा अन्य कार्यालयों से प्राप्त पत्र संबंधित फाइल पर रखे जाएँ। "
        "बंद फाइलें कार्रवाई पूरी होने के बाद अभिलेख कक्ष में भेजी जाएँ। इस ज्ञापन के जारी होने "
        "की तिथि से पंद्रह दिन के भीतर की गई कार्रवाई की रिपोर्ट भेजी जाए। {fy} के दौरान {scheme} "
        "के लिए स्वीकृत {rs} लाख रुपये उसी लेखा शीर्ष में दर्ज किए जाएँ और अव्ययित राशि वित्तीय "
        "वर्ष समाप्त होने से पहले समर्पित की जाए। यह सक्षम प्राधिकारी के अनुमोदन से जारी किया जाता है।"
    ),
    (
        "परिपत्र संख्या {n}/स्था./{fy} दिनांक {date}। {org} के अधीन सभी कार्यालय प्रमुखों को "
        "सूचित किया जाता है कि {scheme} की समय-सारणी {date2} से संशोधित कर दी गई है। अंतिम तिथि "
        "को {hours} बजे के बाद प्राप्त आवेदन स्वीकार नहीं किए जाएँगे। {dist}, {state} में पिछली "
        "तिमाही में {tot} {noun} का निरीक्षण किया गया; {sc} निर्धारित मानक पर खरे उतरे और {st} "
        "के लिए दूसरी बार निरीक्षण आवश्यक रहा। निरीक्षण अधिकारियों को दौरे के नोट सात कार्य "
        "दिवसों में पोर्टल पर अपलोड करने होंगे और प्रत्येक अग्रेषण पत्र पर इस परिपत्र की संख्या "
        "लिखनी होगी। {officer} समीक्षा बैठक की अध्यक्षता करेंगे और कार्यवृत्त क्षेत्रीय कार्यालयों "
        "को भेजा जाएगा। जन शिकायत से जुड़े कर्मचारी प्रत्येक आवेदन की पावती उसी दिन दें और "
        "निर्धारित समय में निपटान करें। यदि उस अवधि में उत्तर न दिया जा सके तो विलंब का कारण "
        "बताते हुए अंतरिम उत्तर जारी किया जाए। यह परिपत्र कार्यालय के सूचना पट्ट पर भी लगाया जाए।"
    ),
    (
        "{scheme} की समीक्षा समिति की बैठक {date} को {hours} बजे कमरा {room} में {officer} की "
        "अध्यक्षता में हुई। {org} तथा {dist}, {state} के क्षेत्रीय कार्यालयों के प्रतिनिधि उपस्थित "
        "रहे। समिति ने नोट किया कि पिछले माह तक {tot} {noun} दर्ज हुए थे, जबकि लक्ष्य {target} "
        "का था। यह तय हुआ कि {sc} इकाई की कमी {date2} तक पूरी की जाएगी और पाक्षिक विवरण ई-मेल से "
        "भेजा जाएगा। अध्यक्ष ने निदेश दिया कि प्रकाशित आँकड़े लिखित स्पष्टीकरण के बिना न बदले "
        "जाएँ और {fy} के विवरण में भौतिक तथा वित्तीय दोनों प्रगति दिखाई जाए। चालू वर्ष के लिए "
        "{rs} करोड़ रुपये का आवंटन नोट किया गया, जिसमें से अब तक {pct} प्रतिशत जारी हो चुका है। "
        "सदस्यों ने अनुरोध किया कि जिला रिपोर्ट आने के बाद अगली बैठक तय की जाए। यह कार्यवृत्त "
        "संबंधित कार्यालयों की सूचना और आवश्यक कार्रवाई के लिए जारी किया जाता है तथा संदर्भ "
        "संख्या {n} के अधीन फाइल पर रखा जाए।"
    ),
    (
        "विषय: {date} को समाप्त तिमाही के लिए {scheme} की तिमाही विवरणी अग्रेषित करने के संबंध में। "
        "महोदय, मुझे {dist}, {state} के कार्यालय से प्राप्त तिमाही विवरणी अग्रेषित करने और यह "
        "अनुरोध करने का निदेश हुआ है कि आँकड़ों का मिलान {org} द्वारा रखे गए अभिलेख से कर लिया "
        "जाए। विवरणी में {tot} {noun} दिखाए गए हैं, जिनमें पिछली तिमाही से आगे लाए गए {sc} मामले "
        "और तिमाही के दौरान बंद किए गए {st} मामले शामिल हैं। {officer} के कहने पर अधोहस्ताक्षरी "
        "को यह बताना है कि {rs} लाख रुपये के अनुदान का उपयोगिता प्रमाण पत्र अभी प्राप्त नहीं हुआ "
        "है, जबकि नियत तिथि {date2} थी। आपसे अनुरोध है कि हस्ताक्षरित प्रमाण पत्र इस प्रकार भेजें "
        "कि वह उपर्युक्त तिथि को {hours} बजे से पहले इस कार्यालय में पहुँच जाए। यदि विवरणी की कोई "
        "प्रविष्टि गलत पाई जाए तो सुधारा पृष्ठ परिवर्तन का संक्षिप्त नोट देकर अलग से भेजा जाए। इस "
        "विषय के आगे के पत्रों में फाइल संख्या {n} का उल्लेख किया जाए। यह पत्र सक्षम प्राधिकारी के "
        "अनुमोदन से जारी है और इसे अत्यावश्यक माना जाए।"
    ),
]


def hi_passage(i: int, tid: str, title: str, org: str, scheme: str, noun: str) -> str:
    n = 1500 + i * 41
    pct = 11 + (i % 15)
    day = (i % 24) + 1
    month = (i % 11) + 1
    year = 2025 + (i % 2)
    date = f"{day:02d}.{month:02d}.{year}"
    date2 = f"{min(day + 4, 28):02d}.{month + 1:02d}.{year}"
    fy_year = 2024 + (i % 2)
    fy = f"{fy_year}-{str(fy_year + 1)[-2:]}"
    rs = 14 + i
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
    sc = 21 + i
    st = 8 + (i % 18)
    tot = 160 + i * 4
    form = HI_FORMS[i % len(HI_FORMS)]
    body = form.format(
        n=n,
        date=date,
        date2=date2,
        org=org,
        scheme=scheme,
        noun=noun,
        dist=dist,
        state=state,
        tot=tot,
        sc=sc,
        st=st,
        officer=officer,
        hours=hours,
        rs=rs,
        fy=fy,
        room=20 + (i % 15),
        target=tot + 20,
        pct=pct,
        title=title,
        tid=tid,
    )
    tail = (
        f" संबंधित कर्मचारी प्रत्येक अंक ठीक वैसा ही दर्ज करेगा जैसा छपा है और किसी राशि को गोल नहीं करेगा। "
        f"{officer} ने निदेश दिया है कि अनुपालन टिप्पणी में संदर्भ {n} लिखा जाए और वह {date2} को {hours} बजे से "
        f"पहले इस कार्यालय में पहुँचे। टिप्पणी की एक प्रति फाइल पर रखी जाए और दूसरी प्रति उसी दिन लेखा शाखा को भेजी जाए। "
        f"लंबित रसीदें हाशिए में लिखी जा सकती हैं, पर मुख्य विवरण साफ रहे और रजिस्टर के उसी क्रम में हो। "
        f"यदि कोई कागज न मिले तो यह बात एक पंक्ति में लिखी जाए और फाइल दो कार्य दिवस से अधिक न रोकी जाए। "
        f"{hours} बजे के बाद ड्यूटी पर रहने वाला कर्मचारी अंतिम रसीद दर्ज होने तक डाक रजिस्टर खुला रखेगा। "
        f"{dist} का क्षेत्रीय कार्यालय वापसी डाक से प्राप्ति की पुष्टि करेगा और उसी पत्र में वही फाइल संख्या लिखेगा। "
        f"प्रभारी अधिकारी रजिस्टर से मिलान के बाद अंतिम पृष्ठ पर आद्यक्षर करेंगे और जाँची गई प्रति तिमाही फाइल के साथ रखी जाएगी।"
    )
    return body + tail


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
      const source = titles.length <= 1 ? titles[0] ?? 'Exam' : `${titles[0]} +${titles.length - 1} more`
      return {
        text,
        source,
        wordCount: wc,
        keyDepressions: kd,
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
