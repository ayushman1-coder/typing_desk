#!/usr/bin/env python3
"""Write original sample typing papers for the added exams.

These papers are newly written office and court prose. They are not copied
from any board, court, or coaching passage. Length follows each notice:
a candidate at the required speed should have enough text for the full time.
"""

from __future__ import annotations

import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/data/examSamplePapers.ts"

# (preset id, language, minimum words, papers)
# Each paper is (id, title, text).


def words(text: str) -> int:
    return len([w for w in text.split() if w])


PAPERS: dict[str, dict[str, list[tuple[str, str, str]]]] = {}


def add(preset: str, lang: str, paper_id: str, title: str, text: str) -> None:
    PAPERS.setdefault(preset, {}).setdefault(lang, []).append(
        (paper_id, title, " ".join(text.split()))
    )


# --- DSSSB Junior Assistant / LDC: clerk circulars, 10 min, 35/30 ---

add(
    "dsssb-ja",
    "english",
    "dsssb-ja-en-1",
    "Establishment circular on service books",
    """
    Circular No. 41/Estt./2026 dated 12.03.2026. The Head of Office has directed that every
    service book in the establishment section be checked before 28.03.2026. Of the 186 books
    taken up last week, 23 were found without a signed nomination and 11 had no leave account
    for 2025. The dealing hand shall enter the employee number, the date of joining and the
    present pay level exactly as they stand in the book. A book that needs a correction shall
    be listed on a separate sheet, and the correction shall not be made in pencil. Section
    officers will sign the check slip and return it the same day. Papers received from other
    departments after 16:30 hours will be entered in the dak register the next morning, but
    the register of 12.03.2026 must close with the last receipt of that day. The contingent
    bill for Rs. 14,750 sanctioned for stationery shall be booked under the same head, and
    any unspent amount shall be reported before 31.03.2026. Staff on duty will keep one clean
    copy of this circular on the notice board. A reply quoting circular 41 may be sent by
    electronic mail, and a printed copy shall be placed on the establishment file. If a
    nomination form is missing, the fact shall be written in one line and the employee shall
    be asked to submit a fresh form within seven working days. The officer in charge will
    initial the last page after the entries are compared with the register. This issues with
    the approval of the competent authority. No figure in the statement shall be rounded off.
    The regional unit at Dwarka will confirm that its 42 books have been checked and will
    quote the same circular number in that reply. Pending cases may be listed in the margin,
    but the main statement must stay in the same order as the service-book register.
    """,
)
add(
    "dsssb-ja",
    "english",
    "dsssb-ja-en-2",
    "Note on public grievance receipts",
    """
    Office note dated 04.04.2026. During March, the grievance counter received 128 petitions.
    Of these, 97 were acknowledged on the day of receipt, 19 were acknowledged the next
    working day, and 12 were returned because the address or the mobile number was missing.
    The Head of Office has asked that every petition carry a receipt number before it leaves
    the counter. A petition that asks for a copy of an order shall be forwarded to the
    concerned branch with the file number written on the first page. Where a reply cannot be
    given within fifteen days, an interim reply stating the reason for delay shall be issued
    and a copy kept on the grievance file. Smt. N. Kapoor will review the pending list on
    09.04.2026 at 11:00 hours in Room 6. Branch officers shall bring the petitions that are
    older than thirty days and a one-line note on each. The monthly statement, in the enclosed
    format, may reach this office by 06.04.2026, before 15:00 hours. Figures already sent
    shall not be revised without a written explanation. Staff dealing with the public will
    not keep petitions in a personal folder. A petition received by post shall be entered
    with the date of receipt, not the date of the letter. The expenditure of Rs. 6,400 on
    postage during March shall be shown separately from the stationery bill. This note is
    issued for the information of all branches. A copy may be placed on file 418/Grievance.
    The dealing hand shall type every number exactly as it appears in the register and shall
    not add a digit that is not printed there. The counter will remain open until 17:00 hours.
    """,
)
add(
    "dsssb-ja",
    "hindi",
    "dsssb-ja-hi-1",
    "सेवा पुस्तिका जाँच परिपत्र",
    """
    परिपत्र संख्या 41/स्था./2026 दिनांक 12.03.2026। कार्यालय प्रमुख ने निदेश दिया है कि स्थापना
    अनुभाग की प्रत्येक सेवा पुस्तिका 28.03.2026 से पहले जाँच ली जाए। पिछले सप्ताह ली गई 186
    पुस्तिकाओं में से 23 पर हस्ताक्षरित नामांकन नहीं मिला और 11 में वर्ष 2025 का अवकाश लेखा नहीं
    था। संबंधित कर्मचारी कर्मचारी संख्या, कार्यभार ग्रहण की तिथि और वर्तमान वेतन स्तर ठीक वैसे ही
    दर्ज करेगा जैसे पुस्तिका में हैं। जिस पुस्तिका में सुधार चाहिए उसे अलग सूची में लिखा जाए और
    सुधार पेंसिल से न किया जाए। अनुभाग अधिकारी जाँच पर्ची पर हस्ताक्षर कर उसी दिन लौटाएँगे।
    16:30 बजे के बाद अन्य विभागों से आए कागज अगली सुबह डाक रजिस्टर में दर्ज होंगे, पर
    12.03.2026 का रजिस्टर उसी दिन की अंतिम रसीद के साथ बंद होगा। लेखन सामग्री के लिए स्वीकृत
    14,750 रुपये का आकस्मिक बिल उसी लेखा शीर्ष में दर्ज किया जाए और बची राशि 31.03.2026 से पहले
    बताई जाए। ड्यूटी पर तैनात कर्मचारी इस परिपत्र की एक साफ प्रति सूचना पट्ट पर रखेंगे। परिपत्र
    41 का उल्लेख करते हुए उत्तर ई-मेल से भेजा जा सकता है और छपी प्रति स्थापना फाइल पर रखी जाएगी।
    यदि नामांकन प्रपत्र न मिले तो यह बात एक पंक्ति में लिखी जाए और कर्मचारी से सात कार्य दिवस में
    नया प्रपत्र माँगा जाए। प्रभारी अधिकारी रजिस्टर से मिलान के बाद अंतिम पृष्ठ पर आद्यक्षर करेंगे।
    यह सक्षम प्राधिकारी के अनुमोदन से जारी है। विवरण के किसी अंक को गोल नहीं किया जाएगा।
    द्वारका इकाई पुष्टि करेगी कि उसकी 42 पुस्तिकाएँ जाँची जा चुकी हैं और उसी पत्र में यही परिपत्र
    संख्या लिखेगी। लंबित मामले हाशिए में लिखे जा सकते हैं, पर मुख्य विवरण सेवा पुस्तिका रजिस्टर
    के उसी क्रम में रहेगा।
    """,
)
add(
    "dsssb-ja",
    "hindi",
    "dsssb-ja-hi-2",
    "जन शिकायत प्राप्ति टिप्पणी",
    """
    कार्यालय टिप्पणी दिनांक 04.04.2026। मार्च में शिकायत पटल पर 128 प्रार्थना पत्र आए। इनमें से
    97 की पावती उसी दिन दी गई, 19 की पावती अगले कार्य दिवस दी गई और 12 पता या मोबाइल संख्या न
    होने के कारण लौटाए गए। कार्यालय प्रमुख ने कहा है कि पटल से निकलने से पहले प्रत्येक प्रार्थना
    पत्र पर पावती संख्या हो। जिस प्रार्थना पत्र में आदेश की प्रति माँगी गई हो उसे संबंधित शाखा
    को पहले पृष्ठ पर फाइल संख्या लिखकर भेजा जाए। जहाँ पंद्रह दिन में उत्तर न दिया जा सके वहाँ
    विलंब का कारण बताते हुए अंतरिम उत्तर दिया जाए और उसकी प्रति शिकायत फाइल पर रखी जाए। श्रीमती
    एन. कपूर 09.04.2026 को 11:00 बजे कक्ष 6 में लंबित सूची देखेंगी। शाखा अधिकारी तीस दिन से
    पुराने प्रार्थना पत्र और प्रत्येक पर एक पंक्ति की टिप्पणी साथ लाएँगे। मासिक विवरण निर्धारित
    प्रपत्र में 06.04.2026 को 15:00 बजे से पहले इस कार्यालय में पहुँचे। पहले भेजे गए आँकड़े
    लिखित स्पष्टीकरण के बिना नहीं बदले जाएँगे। जनता से संबंधित कर्मचारी प्रार्थना पत्र निजी
    फोल्डर में नहीं रखेंगे। डाक से आया प्रार्थना पत्र पत्र की तिथि से नहीं, प्राप्ति की तिथि से
    दर्ज होगा। मार्च में डाक पर हुए 6,400 रुपये के व्यय को लेखन सामग्री के बिल से अलग दिखाया
    जाए। यह टिप्पणी सभी शाखाओं की जानकारी के लिए जारी है। इसकी एक प्रति फाइल 418/शिकायत पर रखी
    जाए। संबंधित कर्मचारी रजिस्टर का प्रत्येक अंक ठीक वैसा ही टाइप करेगा और वहाँ न छपा कोई अंक
    नहीं जोड़ेगा। पटल 17:00 बजे तक खुला रहेगा।
    """,
)

# --- DSSSB JJA: court registry English, 40 WPM, longer ---

add(
    "dsssb-jja",
    "english",
    "dsssb-jja-en-1",
    "Filing counter note on defective petitions",
    """
    Note for the filing counter, District Court registry, dated 18.02.2026. In the week ending
    14.02.2026 the counter received 214 petitions, appeals and applications. Of these, 37 were
    returned for a missing vakalatnama, 16 for an unsigned affidavit, and 9 because the court
    fee of Rs. 50 or Rs. 100 was not affixed in the manner stated in the last circular. The
    Junior Judicial Assistant on duty shall enter the diary number, the filing date and the
    name of the first petitioner exactly as they appear on the petition. A paper that is
    returned shall carry a short defect slip, and the slip shall be signed before the paper
    leaves the counter. Cause-list matters listed for 20.02.2026 will be checked against the
    file the previous evening. If a file is with a copying branch, the fact shall be written
    in the listing register and the reader of the court shall be informed before 10:00 hours.
    Certified copies applied for on 11.02.2026 and still pending shall be listed separately,
    with the application number and the date of the order. The copying fee of Rs. 5 per page
    shall not be rounded off. Shri R. Malhotra has directed that no file be kept on a personal
    table after 17:30 hours. Files that have been disposed of shall be sent to the record room
    with the index complete. A weekly statement of returned petitions may reach the officer
    in charge by 21.02.2026, before 12:00 hours. This note is for the staff of the filing
    counter and the copying branch. A copy shall be placed on the administrative file of
    February 2026. Every figure in the statement shall be typed as printed in the register.
    The counter will open at 10:00 hours and the last petition of the day will be accepted
    up to 16:00 hours, except on a day the court directs otherwise.
    """,
)
add(
    "dsssb-jja",
    "english",
    "dsssb-jja-en-2",
    "Process and summons register extract",
    """
    Extract from the process branch, dated 07.05.2026. Summons in 64 cases were prepared for
    issue during the first week of May. Of these, 48 were handed to the process server on
    05.05.2026, 11 were held back because the address was incomplete, and 5 were returned by
    the court reader for a correction in the next date of hearing. The process fee entered
    against diary number 3184 is Rs. 75, and the fee against diary number 3191 is Rs. 120.
    Neither amount shall be changed while typing the covering list. The Junior Judicial
    Assistant shall write the case number, the name of the court and the date of hearing on
    each cover. A summons that cannot be served shall be returned with the report of the
    process server attached, and the report shall be placed on the file the same day. Where
    the next date is within seven days, the branch shall inform the reader before noon. The
    officer in charge will check ten covers at random on 08.05.2026 at 15:30 hours. Staff
    shall not use abbreviation for the name of a party. If a name is long, it shall be typed
    in full on the second line. The register will close at 16:45 hours. Papers received after
    that hour will be entered the next morning with the date of actual receipt. A copy of
    this extract shall be kept with the May process file. The dealing hand shall compare the
    typed list with the register before it is submitted, and shall mark any difference in
    one line. This extract is issued so that the covering list for 09.05.2026 is ready before
    the files are sent to the court rooms. No summons shall leave the branch without the
    diary number written in ink on the office copy.
    """,
)

# --- EPFO SSA: PF office notes ---

add(
    "epfo-ssa",
    "english",
    "epfo-en-1",
    "Claim settlement note",
    """
    Note dated 16.01.2026 on settlement of provident fund claims in the regional office.
    During the fortnight ending 15.01.2026, 240 claims were received. Of these, 188 were
    settled, 31 were returned for a mismatch in the member name, and 21 were waiting for a
    clarification from the employer. The Social Security Assistant shall enter the member
    identification number, the date of receipt and the claim type exactly as they appear on
    the claim form. A claim returned for a defect shall carry the defect code and the date
    of return. The dealing hand shall not change a date of joining that is already printed
    on the service record. Where the employer has not uploaded the exit date, the claim shall
    be listed as pending and the employer shall be asked to complete the entry within seven
    days. Smt. P. Menon will review claims older than twenty days on 19.01.2026 at 11:30
    hours. The fortnightly statement, showing receipts, settlements and returns, may be
    placed before her by 18.01.2026. Amounts paid shall be shown in rupees without rounding.
    A settlement of Rs. 86,450 and a settlement of Rs. 12,075 were cited as examples in the
    last review, and both figures must be copied exactly if they appear again. Staff shall
    not keep claim forms in an unlocked drawer after 17:00 hours. A member who visits the
    facilitation counter shall be given the claim number and the present status in one line.
    This note is issued with the approval of the regional officer. A copy shall be placed
    on the claims file for January 2026. The assistant shall type every identification
    number in full and shall not drop a leading zero.
    """,
)
add(
    "epfo-ssa",
    "english",
    "epfo-en-2",
    "Inspection follow-up letter",
    """
    Letter No. RO/Insp/2026/77 dated 03.06.2026. The undersigned is directed to refer to the
    inspection of M/s. Northline Services on 27.05.2026 and to say that the compliance report
    has not been received. The inspecting officer noted 18 workers on the wage sheet and 15
    members on the contribution statement. The difference of 3 names shall be explained with
    the date of joining of each worker. Contribution for April 2026, amounting to Rs. 1,24,680,
    was deposited on 14.05.2026, one day after the due date. The employer shall state the
    reason for the delay and shall attach the challan. A reply may reach this office by
    12.06.2026, before 16:00 hours. If the reply is not received, the case will be placed
    before the competent authority for further action under the scheme. The establishment
    code shall be quoted on every page of the reply. Copies of wage sheets for February,
    March and April 2026 shall be enclosed, and each sheet shall be signed by the authorised
    person. Figures shall be typed as they appear on the challan. The regional office will
    not accept a reply that gives only a total without the month-wise breakup. This letter
    is issued for compliance. A copy is placed on the inspection file, and a second copy is
    sent to the accounts section the same day. The dealing assistant shall enter the letter
    number in the despatch register before the envelope is sealed. Staff on the receipt
    counter will acknowledge the reply on the day it arrives and will not hold it for want
    of a covering note.
    """,
)
add(
    "epfo-ssa",
    "hindi",
    "epfo-hi-1",
    "दावा निपटान टिप्पणी",
    """
    क्षेत्रीय कार्यालय में भविष्य निधि दावों के निपटान पर टिप्पणी, दिनांक 16.01.2026।
    15.01.2026 को समाप्त पखवाड़े में 240 दावे प्राप्त हुए। इनमें से 188 निपटाए गए, 31 सदस्य के
    नाम में अंतर के कारण लौटाए गए और 21 नियोक्ता से स्पष्टीकरण की प्रतीक्षा में थे। सामाजिक
    सुरक्षा सहायक सदस्य पहचान संख्या, प्राप्ति की तिथि और दावे का प्रकार ठीक वैसे ही दर्ज करेगा
    जैसे दावा प्रपत्र पर हैं। दोष के कारण लौटाए गए दावे पर दोष कूट और लौटाने की तिथि लिखी जाएगी।
    संबंधित कर्मचारी सेवा अभिलेख पर पहले से छपी कार्यभार ग्रहण तिथि नहीं बदलेगा। जहाँ नियोक्ता
    ने निकास तिथि नहीं डाली है वहाँ दावा लंबित सूची में रखा जाए और नियोक्ता से सात दिन में
    प्रविष्टि पूरी करने को कहा जाए। श्रीमती पी. मेनन 19.01.2026 को 11:30 बजे बीस दिन से पुराने
    दावे देखेंगी। प्राप्ति, निपटान और वापसी दिखाता पखवाड़े का विवरण 18.01.2026 तक उनके समक्ष
    रखा जाए। भुगतान की गई राशि बिना गोल किए रुपये में दिखाई जाए। पिछली समीक्षा में 86,450 रुपये
    और 12,075 रुपये के दो निपटान उदाहरण के रूप में आए थे, और यदि वे फिर आएँ तो दोनों अंक ठीक
    वैसे ही लिखे जाएँ। कर्मचारी 17:00 बजे के बाद दावा प्रपत्र खुली दराज में नहीं रखेंगे। सुविधा
    पटल पर आने वाले सदस्य को दावा संख्या और वर्तमान स्थिति एक पंक्ति में बताई जाए। यह टिप्पणी
    क्षेत्रीय अधिकारी के अनुमोदन से जारी है। इसकी एक प्रति जनवरी 2026 की दावा फाइल पर रखी जाए।
    सहायक प्रत्येक पहचान संख्या पूरी टाइप करेगा और आगे का शून्य नहीं हटाएगा।
    """,
)
add(
    "epfo-ssa",
    "hindi",
    "epfo-hi-2",
    "निरीक्षण अनुवर्ती पत्र",
    """
    पत्र संख्या क्षे.का./निरी./2026/77 दिनांक 03.06.2026। अधोहस्ताक्षरी को मेसर्स नॉर्थलाइन
    सर्विसेज के 27.05.2026 के निरीक्षण का संदर्भ लेने और यह कहने का निदेश हुआ है कि अनुपालन
    रिपोर्ट अभी प्राप्त नहीं हुई है। निरीक्षण अधिकारी ने मजदूरी पत्रक पर 18 कामगार और अंशदान
    विवरण पर 15 सदस्य नोट किए। 3 नामों के अंतर को प्रत्येक कामगार की कार्यभार ग्रहण तिथि के साथ
    समझाया जाए। अप्रैल 2026 का 1,24,680 रुपये का अंशदान 14.05.2026 को जमा हुआ, जो नियत तिथि के
    एक दिन बाद है। नियोक्ता विलंब का कारण बताए और चालान संलग्न करे। उत्तर 12.06.2026 को 16:00
    बजे से पहले इस कार्यालय में पहुँच सकता है। यदि उत्तर न मिले तो मामला आगे की कार्रवाई के लिए
    सक्षम प्राधिकारी के समक्ष रखा जाएगा। उत्तर के प्रत्येक पृष्ठ पर स्थापना कूट लिखा जाए।
    फरवरी, मार्च और अप्रैल 2026 के मजदूरी पत्रकों की प्रतियाँ संलग्न हों और प्रत्येक पत्रक पर
    अधिकृत व्यक्ति के हस्ताक्षर हों। अंक चालान पर छपे अंकों के अनुसार टाइप किए जाएँ। क्षेत्रीय
    कार्यालय ऐसा उत्तर स्वीकार नहीं करेगा जिसमें माहवार विवरण के बिना केवल योग दिया गया हो। यह
    पत्र अनुपालन के लिए जारी है। एक प्रति निरीक्षण फाइल पर रखी गई है और दूसरी प्रति उसी दिन
    लेखा अनुभाग को भेजी गई है। संबंधित सहायक लिफाफा बंद होने से पहले प्रेषण रजिस्टर में पत्र
    संख्या दर्ज करेगा। प्राप्ति पटल का कर्मचारी उत्तर आने के दिन उसकी पावती देगा और आवरण टिप्पणी
    न होने के कारण उसे नहीं रोकेगा।
    """,
)

# --- UPSSSC JA: 5 minutes, shorter papers, both languages ---

add(
    "upsssc-ja",
    "english",
    "upsssc-en-1",
    "Short office order on dak",
    """
    Office order dated 21.02.2026. All sections will enter incoming dak on the day it is
    received. Of the 64 letters received on 20.02.2026, 58 were marked to the concerned
    section the same day and 6 were kept back because the subject was not clear. The junior
    assistant shall write the diary number, the date and the section in the register. A
    letter marked urgent shall be placed before the section officer within one hour. Papers
    received after 17:00 hours will be entered the next morning. The register will be signed
    at the close of each day. No letter shall be kept in a personal file. A reply quoting
    this order may be sent if any entry in the register is found wrong. Figures shall be
    typed as printed. This order is issued for immediate compliance.
    """,
)
add(
    "upsssc-ja",
    "english",
    "upsssc-en-2",
    "Short note on leave account",
    """
    Note dated 08.05.2026. The leave account of 27 employees was checked this week. In 4
    cases the earned leave balance did not match the last sanction order. The junior
    assistant shall correct the account only after the sanction order is placed on the file.
    A balance of 18 days and a balance of 7 days were found in two accounts, and both figures
    shall be written as they stand. The corrected list may be submitted by 11.05.2026, before
    14:00 hours. Staff shall not change a date of joining while typing the list. The section
    officer will sign the list after the check. A copy shall be kept with the establishment
    file for May 2026. This note is issued for compliance by the establishment section.
    """,
)
add(
    "upsssc-ja",
    "hindi",
    "upsssc-hi-1",
    "डाक पर संक्षिप्त आदेश",
    """
    कार्यालय आदेश दिनांक 21.02.2026। सभी अनुभाग आने वाली डाक उसी दिन दर्ज करेंगे जिस दिन वह
    प्राप्त हो। 20.02.2026 को आए 64 पत्रों में से 58 उसी दिन संबंधित अनुभाग को भेजे गए और 6
    विषय स्पष्ट न होने के कारण रोके गए। कनिष्ठ सहायक रजिस्टर में डायरी संख्या, तिथि और अनुभाग
    लिखेगा। अत्यावश्यक अंकित पत्र एक घंटे के भीतर अनुभाग अधिकारी के समक्ष रखा जाए। 17:00 बजे के
    बाद आए कागज अगली सुबह दर्ज होंगे। प्रत्येक दिन के अंत में रजिस्टर पर हस्ताक्षर होंगे। कोई
    पत्र निजी फाइल में नहीं रखा जाएगा। यदि रजिस्टर की कोई प्रविष्टि गलत पाई जाए तो इस आदेश का
    उल्लेख करते हुए उत्तर भेजा जा सकता है। अंक छपे हुए अंकों के अनुसार टाइप किए जाएँ। यह आदेश
    तत्काल अनुपालन के लिए जारी है।
    """,
)
add(
    "upsssc-ja",
    "hindi",
    "upsssc-hi-2",
    "अवकाश लेखा संक्षिप्त टिप्पणी",
    """
    टिप्पणी दिनांक 08.05.2026। इस सप्ताह 27 कर्मचारियों का अवकाश लेखा जाँचा गया। 4 मामलों में
    अर्जित अवकाश का शेष अंतिम स्वीकृति आदेश से नहीं मिला। कनिष्ठ सहायक फाइल पर स्वीकृति आदेश
    रखे जाने के बाद ही लेखा सुधारेगा। दो खातों में 18 दिन और 7 दिन का शेष मिला, और दोनों अंक
    जैसे हैं वैसे ही लिखे जाएँ। सुधारी सूची 11.05.2026 को 14:00 बजे से पहले प्रस्तुत की जा
    सकती है। सूची टाइप करते समय कर्मचारी कार्यभार ग्रहण की तिथि नहीं बदलेगा। जाँच के बाद अनुभाग
    अधिकारी सूची पर हस्ताक्षर करेंगे। एक प्रति मई 2026 की स्थापना फाइल के साथ रखी जाए। यह
    टिप्पणी स्थापना अनुभाग के अनुपालन के लिए जारी है।
    """,
)

# --- RSSB clerk speed paper: 500 English / 400 Hindi ---

add(
    "rssb-clerk",
    "english",
    "rssb-en-1",
    "District office circular on muster and bills",
    """
    Circular No. 19/2026 dated 02.02.2026 from the district establishment section. The
    collector has directed that muster rolls for January 2026 be closed by 06.02.2026. In
    the last check, 9 offices had not marked absence for 3 or more days, and 4 offices had
    sent the roll without the signature of the drawing officer. The clerk shall enter the
    employee code, the number of days present and the number of days of leave exactly as
    they appear on the roll. A roll that arrives after 06.02.2026 shall be listed separately
    and shall not be mixed with the rolls received on time. The contingent bill for office
    expenses of Rs. 28,640 shall be prepared in the prescribed form. Any amount above the
    sanctioned limit shall be shown with the sanction number. Staff shall not round off a
    rupee figure. The treasury schedule will be submitted on 09.02.2026 before 13:00 hours.
    Section officers will confirm that service stamps and court-fee stamps issued during
    January have been entered in the stamp register. Of the 120 stamp entries checked, 7
    were found without the initials of the official who issued them. Those entries shall be
    completed before the register is closed. Incoming letters from the divisional office
    shall be marked the same day. A letter that asks for a factual report shall be placed
    before the officer in charge with the relevant file. If the file is not in the section,
    the fact shall be written on the letter and the letter shall not be kept waiting for
    more than two working days. The weekly arrear statement may reach the district office by
    07.02.2026. Figures already reported shall not be changed without a note signed by the
    section officer. This circular is issued for compliance by all subordinate offices in
    the district. A copy shall be displayed on the notice board, and a second copy shall be
    placed on file 19/Estt./2026. The dealing clerk shall type every code in full. A reply
    from a tehsil office shall quote circular 19 and shall state the number of rolls closed.
    Offices at Amber and Sanganer will send their confirmation by electronic mail and will
    also send a signed copy by hand. The officer in charge will initial the consolidated
    statement after it is compared with the rolls. Pending items may be written at the end
    of the statement, but the order of offices shall follow the district list.
    """,
)
add(
    "rssb-clerk",
    "english",
    "rssb-en-2",
    "Note on pension papers and dispatch",
    """
    Office note dated 17.04.2026. Pension papers of 36 employees due to retire up to
    30.06.2026 were reviewed. In 8 cases the service book did not contain the last pay
    fixation, and in 5 cases the nomination was older than the latest family declaration.
    The clerk dealing with pension shall list each case with the employee code, the date of
    retirement and the paper that is missing. A case shall not be marked complete until the
    missing paper is placed on the file. The accounts section has asked that the calculation
    sheet show the last basic pay, the dearness allowance and the qualifying service in
    separate columns. Qualifying service of 28 years and 6 months, and qualifying service of
    31 years and 2 months, were noted in two cases; both shall be typed as written and not
    converted into a single figure. The first batch of complete papers may be sent to the
    pension sanctioning authority by 24.04.2026. Dispatch shall be entered in the register
    with the date and the mode of sending. A paper sent by hand shall carry the signature of
    the person who received it. Staff shall not keep pension files on an open rack after
    office hours. The record room will accept only those files whose index is complete.
    Shri M. Sharma will hold a review on 21.04.2026 at 12:00 hours. Branch clerks shall
    bring the files that are still incomplete and a one-line reason for each. The review
    note shall be typed the same day and placed on the pension file. Incoming reminders
    from the directorate shall be acknowledged within two working days. Where a reminder
    cannot be answered in that time, an interim reply shall state the date by which the
    full reply will be sent. Expenditure of Rs. 3,250 on postage for pension papers during
    March shall be booked under the postage head. This note is issued with the approval of
    the officer in charge. A copy shall be given to the accounts section. Every date in the
    list shall be typed in the same form, day, month and year, and no date shall be written
    in words. The dealing clerk shall compare the typed list with the service books before
    the list is submitted.
    """,
)
add(
    "rssb-clerk",
    "hindi",
    "rssb-hi-1",
    "मस्टर और बिल पर जिला परिपत्र",
    """
    जिला स्थापना अनुभाग का परिपत्र संख्या 19/2026 दिनांक 02.02.2026। कलेक्टर ने निदेश दिया है
    कि जनवरी 2026 की मस्टर रोल 06.02.2026 तक बंद कर दी जाएँ। पिछली जाँच में 9 कार्यालयों ने 3
    या अधिक दिन की अनुपस्थिति अंकित नहीं की थी और 4 कार्यालयों ने आहरण अधिकारी के हस्ताक्षर के
    बिना रोल भेजी थी। लिपिक कर्मचारी कूट, उपस्थित दिनों की संख्या और अवकाश के दिनों की संख्या
    ठीक वैसे ही दर्ज करेगा जैसे रोल पर हैं। 06.02.2026 के बाद आई रोल अलग सूची में रखी जाए और
    समय पर आई रोल के साथ न मिलाई जाए। कार्यालय व्यय के 28,640 रुपये का आकस्मिक बिल निर्धारित
    प्रपत्र में तैयार किया जाए। स्वीकृत सीमा से अधिक कोई राशि स्वीकृति संख्या के साथ दिखाई जाए।
    कर्मचारी रुपये के अंक को गोल नहीं करेंगे। कोष अनुसूची 09.02.2026 को 13:00 बजे से पहले
    प्रस्तुत होगी। अनुभाग अधिकारी पुष्टि करेंगे कि जनवरी में जारी सेवा टिकट और न्यायिक टिकट
    टिकट रजिस्टर में दर्ज हो चुके हैं। जाँची गई 120 प्रविष्टियों में से 7 पर जारी करने वाले
    अधिकारी के आद्यक्षर नहीं थे। रजिस्टर बंद होने से पहले वे प्रविष्टियाँ पूरी की जाएँ। संभाग
    कार्यालय से आए पत्र उसी दिन अंकित किए जाएँ। तथ्यात्मक रिपोर्ट माँगने वाला पत्र संबंधित फाइल
    के साथ प्रभारी अधिकारी के समक्ष रखा जाए। यदि फाइल अनुभाग में न हो तो यह बात पत्र पर लिखी
    जाए और पत्र दो कार्य दिवस से अधिक प्रतीक्षा में न रखा जाए। साप्ताहिक बकाया विवरण
    07.02.2026 तक जिला कार्यालय पहुँच सकता है। पहले भेजे गए आँकड़े अनुभाग अधिकारी द्वारा
    हस्ताक्षरित टिप्पणी के बिना नहीं बदले जाएँगे। यह परिपत्र जिले के सभी अधीनस्थ कार्यालयों के
    अनुपालन के लिए जारी है। एक प्रति सूचना पट्ट पर लगाई जाए और दूसरी प्रति फाइल 19/स्था./2026
    पर रखी जाए। संबंधित लिपिक प्रत्येक कूट पूरा टाइप करेगा। तहसील कार्यालय का उत्तर परिपत्र 19
    का उल्लेख करेगा और बंद की गई रोल की संख्या बताएगा। आमेर और सांगानेर के कार्यालय ई-मेल से
    पुष्टि भेजेंगे और हस्ताक्षरित प्रति भी हाथ से भेजेंगे। प्रभारी अधिकारी रोल से मिलान के बाद
    समेकित विवरण पर आद्यक्षर करेंगे। लंबित मद विवरण के अंत में लिखे जा सकते हैं, पर कार्यालयों
    का क्रम जिला सूची के अनुसार रहेगा।
    """,
)
add(
    "rssb-clerk",
    "hindi",
    "rssb-hi-2",
    "पेंशन कागज और प्रेषण टिप्पणी",
    """
    कार्यालय टिप्पणी दिनांक 17.04.2026। 30.06.2026 तक सेवानिवृत्त होने वाले 36 कर्मचारियों के
    पेंशन कागज देखे गए। 8 मामलों में सेवा पुस्तिका में अंतिम वेतन निर्धारण नहीं था और 5 मामलों
    में नामांकन नवीनतम पारिवारिक घोषणा से पुराना था। पेंशन का कार्य देखने वाला लिपिक प्रत्येक
    मामले को कर्मचारी कूट, सेवानिवृत्ति की तिथि और missing कागज के साथ सूचीबद्ध करेगा। missing
    कागज फाइल पर रखे जाने तक मामला पूर्ण अंकित नहीं किया जाएगा। लेखा अनुभाग ने कहा है कि गणना
    पत्रक में अंतिम मूल वेतन, महँगाई भत्ता और अर्हक सेवा अलग स्तंभों में दिखाई जाए। दो मामलों
    में 28 वर्ष 6 माह और 31 वर्ष 2 माह की अर्हक सेवा नोट की गई; दोनों जैसे लिखे हैं वैसे ही
    टाइप किए जाएँ और एक अंक में न बदले जाएँ। पूर्ण कागजों की पहली खेप 24.04.2026 तक पेंशन
    स्वीकृति प्राधिकारी को भेजी जा सकती है। प्रेषण रजिस्टर में तिथि और भेजने का माध्यम दर्ज
    होगा। हाथ से भेजे गए कागज पर प्राप्तकर्ता के हस्ताक्षर होंगे। कर्मचारी कार्यालय समय के बाद
    पेंशन फाइल खुली रैक पर नहीं रखेंगे। अभिलेख कक्ष केवल वही फाइल लेगा जिसकी सूची पूरी हो।
    श्री एम. शर्मा 21.04.2026 को 12:00 बजे समीक्षा करेंगे। शाखा लिपिक अभी अधूरी फाइलें और
    प्रत्येक का एक पंक्ति का कारण साथ लाएँगे। समीक्षा टिप्पणी उसी दिन टाइप कर पेंशन फाइल पर
    रखी जाए। निदेशालय से आए अनुस्मारक की पावती दो कार्य दिवस में दी जाए। जहाँ उतने समय में
    उत्तर न दिया जा सके वहाँ अंतरिम उत्तर में वह तिथि लिखी जाए जिस तक पूरा उत्तर भेजा जाएगा।
    मार्च में पेंशन कागजों की डाक पर हुए 3,250 रुपये के व्यय को डाक शीर्ष में दर्ज किया जाए।
    यह टिप्पणी प्रभारी अधिकारी के अनुमोदन से जारी है। एक प्रति लेखा अनुभाग को दी जाए। सूची की
    प्रत्येक तिथि एक ही रूप में, दिन, माह और वर्ष, टाइप की जाए और कोई तिथि शब्दों में न लिखी
    जाए। संबंधित लिपिक सूची प्रस्तुत करने से पहले टाइप की गई सूची का सेवा पुस्तिकाओं से मिलान
    करेगा।
    """,
)

# Fix accidental English word in Hindi paper - rewrite that sentence by replacing after generation if needed.
# The Hindi text above contains the English word "missing". Replace it now.
PAPERS["rssb-clerk"]["hindi"][1] = (
    "rssb-hi-2",
    "पेंशन कागज और प्रेषण टिप्पणी",
    PAPERS["rssb-clerk"]["hindi"][1][2]
    .replace("और missing कागज के साथ", "और छूटे कागज के साथ")
    .replace("missing कागज फाइल पर रखे जाने तक", "छूटा कागज फाइल पर रखे जाने तक"),
)

# --- Supreme Court JCA: formal registry English ---

add(
    "sci-jca",
    "english",
    "sci-en-1",
    "Registry note on listing and defects",
    """
    Registry note dated 10.03.2026. In the week ending 06.03.2026, 96 fresh matters were
    placed before the filing section. Of these, 22 were marked defective: 9 for a missing
    vakalatnama, 7 for an incomplete index, and 6 because the court fee did not match the
    schedule. The Junior Court Assistant shall enter the diary number, the date of filing
    and the name of the first party exactly as they appear on the paper book. A defective
    matter shall not be listed until the defect is removed or the Registrar directs
    otherwise. Matters already cured shall be placed in the list for 12.03.2026 in the order
    of their diary numbers. The cause list shall show the court number, the item number and
    the short title. Staff shall not shorten the name of a party. Where a matter is tagged
    with an earlier diary number, both numbers shall be typed on the office note. Certified
    copies applied for on 02.03.2026 and still pending shall be reported with the application
    number. The copying fee shall be typed as entered in the fee register, including a fee
    of Rs. 15 and a fee of Rs. 40 noted in the last check. Shri A. Banerjee has directed that
    files required in court the next morning be sent to the court master before 18:00 hours.
    A file that cannot be traced shall be reported in writing the same evening. This note is
    issued for the staff of the filing and listing sections. A copy shall be placed on the
    administrative file for March 2026. Every figure shall be typed as printed, and no diary
    number shall be altered to match a later entry. The section will close the defect
    register at 17:00 hours.
    """,
)
add(
    "sci-jca",
    "english",
    "sci-en-2",
    "Note on paper books and mentioning slips",
    """
    Note dated 22.06.2026 on paper books received for the week. The listing section received
    58 paper books. Of these, 46 were complete, 8 lacked a translated annexure, and 4 were
    returned because the pagination did not match the index. The Junior Court Assistant on
    duty shall check the index against the paper book before the book is sent to the court
    master. A missing page shall be noted on the defect slip with the page number. Mentioning
    slips for 23.06.2026 shall be placed before the Registrar by 15:30 hours, and each slip
    shall carry the diary number and the ground for mentioning. A slip that arrives after
    that hour shall be kept for the next day unless the Registrar directs that it be taken
    up. Staff shall type the case title in full on the first line and the names of counsel
    on the next line. Abbreviation of a statute is not permitted on the listing note. The
    office copy of the cause list shall be compared with the signed list before it is placed
    on the file. If an item is deleted, the deletion shall be marked and initialled. Records
    requisitioned from a High Court shall be entered with the date of the requisition and
    the date of receipt. A record received on 18.06.2026 was entered under diary number
    4412, and that entry shall not be changed while the list is typed. This note is for
    immediate compliance. A copy shall be kept with the June listing file. The dealing
    assistant shall not leave a paper book on the counter after 17:30 hours.
    """,
)

# --- Delhi High Court JJA ---

add(
    "dhc-jja",
    "english",
    "dhc-en-1",
    "Filing branch note on petitions",
    """
    Filing branch note, dated 05.02.2026. During the previous week the branch received 173
    petitions and applications. Of these, 29 were returned: 12 for a missing affidavit, 9
    for an incomplete memo of parties, and 8 because the process fee had not been deposited.
    The Junior Judicial Assistant shall enter the filing number, the date and the name of
    the petitioner exactly as they appear on the petition. A returned petition shall carry
    a defect slip stating the defect in one line. Petitions cured and refiled on 04.02.2026
    shall be placed before the dealing officer the same day. The cause list for 06.02.2026
    will be checked against the files on the evening of 05.02.2026. If a file is in the
    copying agency, the reader shall be informed before 10:15 hours. Applications for
    certified copies pending for more than seven days shall be listed with the application
    number and the date of the order. A copying charge of Rs. 6 per page shall be typed as
    entered and shall not be rounded off. Ms. S. Khanna has directed that files not in use
    be returned to the filing racks before 17:15 hours. Disposed files shall go to the
    record room only after the index is complete. The weekly return of returned petitions
    may reach the officer in charge by 07.02.2026, before 11:30 hours. This note is for the
    filing branch and the copying agency. A copy shall be placed on the February
    administrative file. Every number in the return shall be typed as it stands in the
    register. The counter will accept petitions from 10:00 hours to 16:00 hours.
    """,
)
add(
    "dhc-jja",
    "english",
    "dhc-en-2",
    "Note on court records and dates",
    """
    Note dated 14.08.2026. The judicial branch checked 40 files listed for the following
    week. In 6 files the order sheet was not paginated, and in 3 files the last date of
    hearing on the cover did not match the order sheet. The Junior Judicial Assistant shall
    correct the cover only after the order sheet is compared. A date of 21.08.2026 and a
    date of 28.08.2026 appear in the listing note; both shall be typed as written. Files
    required in court shall be arranged in the order of the cause list and sent to the court
    reader before 10:00 hours. A file that is with another branch shall be marked in the
    movement register with the name of the branch and the time of sending. Records received
    from the district court shall be entered on the day of receipt. The receipt shall show
    the case number of this Court and the case number of the district court. Staff shall
    not keep a judicial file at the residence. The officer in charge will inspect ten files
    at random on 15.08.2026 at 16:00 hours. Any mismatch found in that inspection shall be
    corrected the same day and reported in one line. This note is issued for compliance by
    the judicial branch. A copy shall be placed on the administrative file for August 2026.
    The dealing hand shall type the case numbers in full and shall not drop the year.
    """,
)

# --- Patna High Court: English 40 WPM / 400 words, Hindi 30 / 300 ---

add(
    "patna-hc",
    "english",
    "patna-en-1",
    "Computer section note on cause-list data",
    """
    Computer section note dated 11.03.2026. The cause-list data for 12.03.2026 was checked
    against the filing register. Of 128 matters, 119 matched, 6 had a different item number,
    and 3 were present in the register but absent from the draft list. The Computer
    Operator-cum-Typist shall correct the draft only from the filing register and shall not
    type an item number from memory. Each correction shall be listed with the filing number,
    the old item number and the new item number. The corrected list shall be placed before
    the officer in charge by 16:30 hours. A matter tagged with filing number 2048 and a
    matter tagged with filing number 2061 were among the six mismatches; both filing numbers
    shall be typed in full. Staff shall not use a short form for the name of the court.
    Orders uploaded on 10.03.2026 shall be checked for the date, the coram and the operative
    line. If an uploaded order is incomplete, the fact shall be reported before the list is
    frozen. The section will keep a log of corrections, and the log shall be signed at the
    end of the day. Files sent for scanning shall be returned with the page count written on
    the movement slip. A bundle of 86 pages and a bundle of 42 pages were received from the
    judicial branch; both counts shall be entered as written. The operator shall not delete
    an earlier entry in the log. A wrong entry shall be marked and a fresh entry made below
    it. This note is issued for compliance. A copy shall be placed on the March computer
    file. Every figure shall be typed as printed in the register.
    """,
)
add(
    "patna-hc",
    "english",
    "patna-en-2",
    "Note on copying and certified printouts",
    """
    Note dated 02.07.2026. The copying section printed 64 certified copies in the last three
    working days. Of these, 51 were delivered, 9 were waiting for the applicant, and 4 were
    reprinted because a page was faint. The operator shall enter the application number, the
    case number and the number of pages for each copy. A reprint shall carry the date of the
    reprint and the reason in one line. The fee of Rs. 5 per page and the fee of Rs. 10 for
    an urgent copy shall be typed as entered in the fee book. Neither fee shall be rounded
    off. Applications received on 01.07.2026 shall be taken up in the order of receipt.
    Where the record is in court, the application shall be marked pending and the court
    reader informed. The officer in charge will check the pending list on 03.07.2026 at
    12:00 hours. Staff shall not hand over a certified copy without the signature of the
    applicant or the authorised agent. The delivery register shall be closed at 16:30 hours.
    Copies not collected within fifteen days shall be listed separately and kept in the
    copying almirah. This note is for the copying section. A copy shall be placed on the
    July file. The operator shall type every application number in full.
    """,
)
add(
    "patna-hc",
    "hindi",
    "patna-hi-1",
    "वाद सूची आँकड़ा टिप्पणी",
    """
    कंप्यूटर अनुभाग टिप्पणी दिनांक 11.03.2026। 12.03.2026 की वाद सूची के आँकड़ों का फाइलिंग
    रजिस्टर से मिलान किया गया। 128 मामलों में से 119 मिले, 6 में मद संख्या भिन्न थी और 3
    रजिस्टर में थे पर मसौदा सूची में नहीं थे। कंप्यूटर ऑपरेटर सह टंकक मसौदा केवल फाइलिंग
    रजिस्टर से सुधारेगा और मद संख्या स्मरण से नहीं टाइप करेगा। प्रत्येक सुधार फाइलिंग संख्या,
    पुरानी मद संख्या और नई मद संख्या के साथ सूचीबद्ध होगा। सुधारी सूची 16:30 बजे तक प्रभारी
    अधिकारी के समक्ष रखी जाए। फाइलिंग संख्या 2048 और फाइलिंग संख्या 2061 वाले दो मामले उन छह
    में थे; दोनों संख्याएँ पूरी टाइप की जाएँ। कर्मचारी न्यायालय के नाम का संक्षिप्त रूप नहीं
    लिखेंगे। 10.03.2026 को अपलोड किए गए आदेशों में तिथि, न्यायमूर्तिगण और आदेश की पंक्ति जाँची
    जाए। यदि अपलोड किया गया आदेश अधूरा हो तो सूची स्थिर होने से पहले यह बात बताई जाए। अनुभाग
    सुधारों की पंजिका रखेगा और दिन के अंत में पंजिका पर हस्ताक्षर होंगे। स्कैन के लिए भेजी गई
    फाइलें पृष्ठ संख्या लिखी चालान पर्ची के साथ लौटाई जाएँ। न्यायिक शाखा से 86 पृष्ठ और 42
    पृष्ठ के दो बंडल आए; दोनों गिनती जैसे लिखी हैं वैसे दर्ज हों। ऑपरेटर पंजिका की पुरानी
    प्रविष्टि नहीं मिटाएगा। गलत प्रविष्टि चिह्नित कर उसके नीचे नई प्रविष्टि की जाए। यह टिप्पणी
    अनुपालन के लिए जारी है। एक प्रति मार्च की कंप्यूटर फाइल पर रखी जाए। प्रत्येक अंक रजिस्टर
    में छपे अंक के अनुसार टाइप किया जाए।
    """,
)
add(
    "patna-hc",
    "hindi",
    "patna-hi-2",
    "प्रमाणित प्रति टिप्पणी",
    """
    टिप्पणी दिनांक 02.07.2026। नकल अनुभाग ने पिछले तीन कार्य दिवसों में 64 प्रमाणित प्रतियाँ
    छापीं। इनमें से 51 दी गईं, 9 आवेदक की प्रतीक्षा में थीं और 4 एक पृष्ठ धुँधला होने के कारण
    फिर छापी गईं। ऑपरेटर प्रत्येक प्रति के लिए आवेदन संख्या, वाद संख्या और पृष्ठ संख्या दर्ज
    करेगा। दोबारा छपी प्रति पर दोबारा छापने की तिथि और कारण एक पंक्ति में लिखा जाए। प्रति पृष्ठ
    5 रुपये और अत्यावश्यक प्रति के 10 रुपये का शुल्क शुल्क पुस्तिका में दर्ज शुल्क के अनुसार
    टाइप किया जाए। किसी शुल्क को गोल नहीं किया जाएगा। 01.07.2026 को आए आवेदन प्राप्ति के क्रम
    में लिए जाएँ। जहाँ अभिलेख न्यायालय में हो वहाँ आवेदन लंबित अंकित किया जाए और न्यायालय रीडर
    को बताया जाए। प्रभारी अधिकारी 03.07.2026 को 12:00 बजे लंबित सूची देखेंगे। कर्मचारी आवेदक
    या अधिकृत प्रतिनिधि के हस्ताक्षर के बिना प्रमाणित प्रति नहीं देंगे। वितरण रजिस्टर 16:30 बजे
    बंद होगा। पंद्रह दिन में न ली गई प्रतियाँ अलग सूची में रखकर नकल अलमारी में रखी जाएँ। यह
    टिप्पणी नकल अनुभाग के लिए है। एक प्रति जुलाई की फाइल पर रखी जाए। ऑपरेटर प्रत्येक आवेदन
    संख्या पूरी टाइप करेगा।
    """,
)

# --- Allahabad HC RO/ARO: ~500 English words, 20 min, 25 WPM ---

add(
    "allahabad-hc",
    "english",
    "alld-en-1",
    "Review section note on pending files",
    """
    Review section note dated 09.04.2026. The section examined 72 files that were pending
    for scrutiny. Of these, 49 were found in order, 14 needed a correction in the index,
    and 9 were returned to the filing section because a required annexure was missing. The
    Review Officer shall record the file number, the date of receipt and the nature of the
    defect in the scrutiny register. A file shall not be marked ready for listing until the
    index matches the paper book. Where an annexure is in a language other than English or
    Hindi, the section shall check whether a translation has been filed. If the translation
    is missing, the file shall be returned with a defect note and shall not be kept in the
    review rack. Files received on 07.04.2026 shall be taken up before files received on
    08.04.2026, except where the Registrar has marked a file urgent. An urgent file shall
    be placed before the Assistant Registrar the same day. The weekly statement of pending
    scrutiny may reach the section officer by 11.04.2026, before 15:00 hours. Figures in
    that statement shall be typed as they stand in the register. A count of 14 defective
    files and a count of 9 returned files were noted in this review; both counts shall be
    copied exactly. Staff shall not write remarks on the paper book. Remarks shall be
    written on the office note and the note shall be tagged to the file. The section will
    close the scrutiny register at 17:00 hours. Files required by the court the next morning
    shall be sent to the court officer before 18:00 hours. A file that cannot be sent shall
    be reported in writing. Certified copies prepared from a reviewed file shall show the
    same pagination as the paper book. If a page is illegible, the copying section shall be
    asked to reprint that page before the copy is certified. Shri V. Tripathi will inspect
    ten files at random on 10.04.2026 at 12:30 hours. The files for that inspection shall
    be kept ready with the scrutiny note on top. This note is issued for the review section.
    A copy shall be placed on the administrative file for April 2026. The dealing hand shall
    type every file number in full, including the year, and shall not drop a zero that is
    part of the number. Incoming reminders shall be entered on the day they are received.
    Where a reminder asks for the present status, the reply shall state the date of receipt,
    the defect if any, and the date by which the file is expected to be ready. The reply
    shall quote this note if the status has not changed since the last reminder.
    """,
)
add(
    "allahabad-hc",
    "english",
    "alld-en-2",
    "Note on judgment copies and dispatch",
    """
    Note dated 18.08.2026 on copies of judgments sent for preparation. During the fortnight,
    the section received 54 requests for preparation of judgment copies. Of these, 41 were
    completed, 8 were waiting for the signed judgment, and 5 were held because the cause
    title on the request did not match the judgment. The Assistant Review Officer shall
    compare the cause title, the case number and the date of judgment before the copy is
    sent for certification. A mismatch shall be written on the office note and the request
    shall not be processed further until the mismatch is cleared. Case number 1124 of 2025
    and case number 1180 of 2025 were among the five held requests; both numbers shall be
    typed in full. The dispatch register shall show the date of completion, the name of the
    section to which the copy was sent, and the initials of the official who received it.
    A copy sent to the copying section shall carry the page count. A judgment of 16 pages
    and a judgment of 9 pages were completed on 17.08.2026; both page counts shall be
    entered as written. Staff shall not keep a signed judgment on an open table after
    17:15 hours. Signed judgments shall be returned to the officer in charge or locked in
    the section almirah. The fortnightly statement may be submitted by 20.08.2026. Figures
    already sent shall not be revised without a signed note. Incoming requests from the
    filing section shall be acknowledged on the day of receipt. Where a request cannot be
    completed within three working days, the reason shall be written on the request and the
    filing section informed. This note is issued with the approval of the section officer.
    A copy shall be placed on the August file. The dealing hand shall type dates in the
    form day, month and year, and shall not write a month in words. The officer in charge
    will initial the statement after it is compared with the dispatch register. Pending
    requests may be listed at the end, but completed requests shall stay in the order of
    the register. No page of a judgment shall be rearranged while the copy is prepared.
    """,
)

# --- BSSC Inter Level clerk ---

add(
    "bssc-ldc",
    "english",
    "bssc-en-1",
    "District clerk note on receipts",
    """
    Office note dated 13.01.2026. The receipt section entered 142 letters during the week
    ending 10.01.2026. Of these, 118 were marked to the concerned branch the same day, 16
    were marked the next morning, and 8 were kept back because the enclosure mentioned in
    the letter was not found. The lower division clerk shall enter the receipt number, the
    date and the branch in the receipt register. A letter with a missing enclosure shall be
    entered with a note of the missing enclosure, and the sender shall be informed. Letters
    marked urgent shall be placed before the branch officer within one hour of receipt. The
    register shall be signed at 17:00 hours. Papers received after that hour shall be
    entered the next working day with the actual date of receipt. The monthly statement of
    receipts may be submitted by 15.01.2026. Figures shall be typed as they appear in the
    register. A total of 142 letters and a total of 8 letters with missing enclosures were
    noted; both totals shall be copied exactly. Staff shall not keep official letters in a
    personal folder. The branch officer will check twenty entries at random on 14.01.2026.
    Any wrong entry found in that check shall be corrected the same day. This note is issued
    for the receipt section. A copy shall be placed on the January file. The clerk shall
    type every receipt number in full and shall not change the year.
    """,
)
add(
    "bssc-ldc",
    "english",
    "bssc-en-2",
    "Note on bill preparation",
    """
    Note dated 26.03.2026. Contingent bills for February 2026 were checked before submission
    to the treasury. Of 18 bills, 13 were in order, 3 lacked the sanction order, and 2 had
    a total that did not match the vouchers. The clerk shall prepare the bill from the
    vouchers and shall not type a total from an earlier draft. A bill of Rs. 9,860 and a
    bill of Rs. 4,215 were among those checked; both amounts shall be typed as written and
    not rounded off. The sanction number shall be written on the bill wherever the amount
    exceeds the ordinary limit. Bills found in order may be sent to the treasury on
    27.03.2026 before 13:00 hours. A bill kept back shall be listed with the reason. The
    drawing officer will sign the bills after the vouchers are compared. Staff shall attach
    the vouchers in the same order as the bill. This note is issued for the accounts branch.
    A copy shall be kept with the March bill file. The clerk shall not alter a voucher
    number while typing the bill. If a voucher number is unclear, the fact shall be reported
    before the bill is signed.
    """,
)
add(
    "bssc-ldc",
    "hindi",
    "bssc-hi-1",
    "प्राप्ति पंजिका टिप्पणी",
    """
    कार्यालय टिप्पणी दिनांक 13.01.2026। प्राप्ति अनुभाग ने 10.01.2026 को समाप्त सप्ताह में 142
    पत्र दर्ज किए। इनमें से 118 उसी दिन संबंधित शाखा को भेजे गए, 16 अगली सुबह भेजे गए और 8
    पत्र में लिखे संलग्नक न मिलने के कारण रोके गए। निम्नवर्गीय लिपिक प्राप्ति रजिस्टर में
    प्राप्ति संख्या, तिथि और शाखा दर्ज करेगा। संलग्नक न मिलने वाला पत्र उस संलग्नक की टिप्पणी
    के साथ दर्ज किया जाए और भेजने वाले को सूचित किया जाए। अत्यावश्यक पत्र प्राप्ति के एक घंटे
    के भीतर शाखा अधिकारी के समक्ष रखे जाएँ। रजिस्टर पर 17:00 बजे हस्ताक्षर होंगे। उसके बाद आए
    कागज अगले कार्य दिवस वास्तविक प्राप्ति तिथि के साथ दर्ज होंगे। प्राप्तियों का मासिक विवरण
    15.01.2026 तक प्रस्तुत किया जा सकता है। अंक रजिस्टर में दिखे अंकों के अनुसार टाइप किए
    जाएँ। 142 पत्र और संलग्नक न मिलने वाले 8 पत्र नोट किए गए; दोनों योग ठीक वैसे ही लिखे
    जाएँ। कर्मचारी सरकारी पत्र निजी फोल्डर में नहीं रखेंगे। शाखा अधिकारी 14.01.2026 को बीस
    प्रविष्टियाँ यादृच्छिक रूप से जाँचेंगे। उस जाँच में मिली गलत प्रविष्टि उसी दिन सुधारी जाए।
    यह टिप्पणी प्राप्ति अनुभाग के लिए जारी है। एक प्रति जनवरी की फाइल पर रखी जाए। लिपिक
    प्रत्येक प्राप्ति संख्या पूरी टाइप करेगा और वर्ष नहीं बदलेगा।
    """,
)
add(
    "bssc-ldc",
    "hindi",
    "bssc-hi-2",
    "बिल तैयारी टिप्पणी",
    """
    टिप्पणी दिनांक 26.03.2026। फरवरी 2026 के आकस्मिक बिल कोषागार भेजने से पहले जाँचे गए। 18
    बिलों में से 13 ठीक थे, 3 में स्वीकृति आदेश नहीं था और 2 का योग वाउचर से नहीं मिला। लिपिक
    बिल वाउचर से तैयार करेगा और पुराने मसौदे से योग नहीं टाइप करेगा। जाँचे गए बिलों में 9,860
    रुपये और 4,215 रुपये के दो बिल थे; दोनों राशियाँ जैसे लिखी हैं वैसे टाइप की जाएँ और गोल न
    की जाएँ। जहाँ राशि सामान्य सीमा से अधिक हो वहाँ बिल पर स्वीकृति संख्या लिखी जाए। ठीक पाए
    गए बिल 27.03.2026 को 13:00 बजे से पहले कोषागार भेजे जा सकते हैं। रोका गया बिल कारण के साथ
    सूचीबद्ध किया जाए। वाउचर मिलान के बाद आहरण अधिकारी बिलों पर हस्ताक्षर करेंगे। कर्मचारी
    वाउचर बिल के उसी क्रम में लगाएँगे। यह टिप्पणी लेखा शाखा के लिए जारी है। एक प्रति मार्च की
    बिल फाइल के साथ रखी जाए। लिपिक बिल टाइप करते समय वाउचर संख्या नहीं बदलेगा। यदि वाउचर
    संख्या स्पष्ट न हो तो बिल पर हस्ताक्षर से पहले यह बात बताई जाए।
    """,
)


MIN_WORDS = {
    ("dsssb-ja", "english"): 380,
    ("dsssb-ja", "hindi"): 310,
    ("dsssb-jja", "english"): 430,
    ("epfo-ssa", "english"): 360,
    ("epfo-ssa", "hindi"): 310,
    ("upsssc-ja", "english"): 180,
    ("upsssc-ja", "hindi"): 160,
    ("rssb-clerk", "english"): 500,
    ("rssb-clerk", "hindi"): 400,
    ("sci-jca", "english"): 360,
    ("dhc-jja", "english"): 380,
    ("patna-hc", "english"): 400,
    ("patna-hc", "hindi"): 300,
    ("allahabad-hc", "english"): 490,
    ("bssc-ldc", "english"): 350,
    ("bssc-ldc", "hindi"): 300,
}


# Extra original paragraphs, used only to bring a paper up to the length a
# candidate at the required speed can finish inside the exam time.
EXTEND: dict[str, str] = {
    "dsssb-ja-en-1": "The establishment branch will also check whether the annual increment certificate for 2025 is pasted in each book. Where the certificate is missing, the name of the employee shall be written in the pending list with the employee number. A fresh certificate shall be obtained from the drawing officer before 25.03.2026. The check slip shall show the number of books checked that day, and the slip shall be kept in the guard file. Staff shall not take a service book out of the section without an entry in the movement register.",
    "dsssb-ja-en-2": "The grievance counter will keep a separate list of petitions that ask for information already available on the office website. Such a petition shall still be acknowledged, and the reply shall give the page where the information is published. A petition received in Hindi shall be entered in Hindi, and the diary number shall not be changed when the reply is drafted in English. The branch will send the March disposal figure again only if the earlier figure is found wrong, and the covering note shall say which figure has changed. The counter supervisor will initial the pending list before it is placed on the file.",
    "dsssb-ja-hi-1": "स्थापना शाखा यह भी जाँचेगी कि प्रत्येक पुस्तिका में वर्ष 2025 का वार्षिक वेतन वृद्धि प्रमाण पत्र चिपका है या नहीं। जहाँ प्रमाण पत्र न हो, कर्मचारी का नाम कर्मचारी संख्या के साथ लंबित सूची में लिखा जाए। आहरण अधिकारी से नया प्रमाण पत्र 25.03.2026 से पहले लिया जाए। जाँच पर्ची पर उस दिन जाँची गई पुस्तिकाओं की संख्या हो और पर्ची गार्ड फाइल में रखी जाए। कर्मचारी चाल रजिस्टर में प्रविष्टि किए बिना सेवा पुस्तिका अनुभाग से बाहर नहीं ले जाएँगे।",
    "dsssb-ja-hi-2": "शिकायत पटल उन प्रार्थना पत्रों की अलग सूची रखेगा जिनमें ऐसी सूचना माँगी गई हो जो कार्यालय की वेबसाइट पर पहले से उपलब्ध है। ऐसे प्रार्थना पत्र की पावती फिर भी दी जाए और उत्तर में वह पृष्ठ बताया जाए जहाँ सूचना प्रकाशित है। हिंदी में आया प्रार्थना पत्र हिंदी में दर्ज होगा, और उत्तर अंग्रेज़ी में तैयार होने पर डायरी संख्या नहीं बदली जाएगी। मार्च का निपटान आँकड़ा केवल तभी फिर भेजा जाए जब पहले वाला आँकड़ा गलत पाया जाए, और आवरण टिप्पणी में लिखा जाए कि कौन सा आँकड़ा बदला है।",
    "dsssb-jja-en-1": "The filing counter will also check that every petition carries the name of the court and the provision under which it is filed. A petition that names the wrong court shall be returned with that defect written on the slip. Caveat petitions received during the week shall be entered in the caveat register before they are sent to the reader. The register shall show the caveat number, the date and the name of the caveator. If a caveat is due to expire within seven days, the reader of the concerned court shall be told before the cause list is issued. Copies of defect slips for 13.02.2026 shall be kept in date order, and a slip shall not be removed once the petition has been refiled. The staff member who accepts a refiled petition shall write the date of refiling beside the old diary number.",
    "dsssb-jja-en-2": "The process branch will keep the returned covers in a separate bundle until the reader confirms the next date. A cover that is reissued shall carry the new date of hearing and the old process number in the margin. The process server shall sign the movement book when covers are handed over and again when unserved covers are returned. If a report says that the addressee has left the address, the report shall be placed on the file and the counsel informed through the reader. The branch shall not prepare a fresh summons until the court passes an order for reissue. At the close of 08.05.2026 the officer in charge will compare the number of covers issued with the number entered in the process register. A cover prepared after that comparison shall be entered as a fresh issue.",
    "epfo-en-1": "The claims section will also match the bank account on the claim form with the account already seeded against the member identification number. Where the two accounts differ, the claim shall be kept pending and the member asked to correct the account through the employer or the facilitation counter. A claim for a deceased member shall carry the death certificate and the list of nominees, and neither paper shall be replaced by a photocopy that is not attested. The assistant shall write the date of death exactly as printed on the certificate. Settled claims shall be entered in the payment scroll the same day, and the scroll shall be signed before it is sent to the accounts section.",
    "epfo-en-2": "The inspection file will also carry the attendance sheet of the visit and the list of workers who were present. If a worker named on the wage sheet was absent on the day of inspection, the employer shall say whether that worker is still in service. The contribution statement for May 2026 shall be enclosed even though the inspection covered April, so that the office can see whether the three missing names were added later. A reply that arrives after 12.06.2026 shall still be placed on the file, but the date of receipt shall be marked in red ink on the office copy. The dealing assistant shall not close the inspection file until the competent authority has seen the compliance report.",
    "epfo-hi-1": "दावा अनुभाग दावा प्रपत्र पर दिए बैंक खाते का मिलान सदस्य पहचान संख्या से पहले से जुड़े खाते से भी करेगा। जहाँ दोनों खाते भिन्न हों वहाँ दावा लंबित रखा जाए और सदस्य से नियोक्ता या सुविधा पटल के माध्यम से खाता सुधारने को कहा जाए। मृत सदस्य के दावे पर मृत्यु प्रमाण पत्र और नामांकितों की सूची हो, और कोई भी कागज बिना सत्यापित छायाप्रति से न बदला जाए। सहायक मृत्यु की तिथि प्रमाण पत्र पर छपी तिथि के अनुसार लिखेगा। निपटाए गए दावे उसी दिन भुगतान सूची में दर्ज हों और सूची लेखा अनुभाग को भेजे जाने से पहले हस्ताक्षरित हो।",
    "epfo-hi-2": "निरीक्षण फाइल पर दौरे की उपस्थिति पत्रक और उपस्थित कामगारों की सूची भी रहेगी। यदि मजदूरी पत्रक पर नामित कोई कामगार निरीक्षण के दिन अनुपस्थित था तो नियोक्ता बताए कि वह कामगार अभी सेवा में है या नहीं। मई 2026 का अंशदान विवरण भी संलग्न हो, यद्यपि निरीक्षण अप्रैल का था, ताकि कार्यालय देख सके कि तीन छूटे नाम बाद में जोड़े गए या नहीं। 12.06.2026 के बाद आया उत्तर भी फाइल पर रखा जाए, पर कार्यालय प्रति पर प्राप्ति की तिथि लाल स्याही से अंकित हो। सक्षम प्राधिकारी अनुपालन रिपोर्ट देख लें, उसके बाद ही संबंधित सहायक निरीक्षण फाइल बंद करेगा।",
    "upsssc-en-1": "The junior assistant will keep the dak pad with the register and will not mark a letter until the diary number is written. A letter addressed to the head of office by name shall still be entered in the same register before it is put up.",
    "upsssc-en-2": "The establishment section will attach the sanction order behind the corrected leave account. A correction made without that order shall be treated as incomplete and returned to the dealing hand the same day. The section officer will check the four corrected accounts before the list is signed, and the checked list will stay with the May file.",
    "upsssc-hi-1": "कनिष्ठ सहायक डाक पैड रजिस्टर के साथ रखेगा और डायरी संख्या लिखे बिना पत्र अंकित नहीं करेगा। कार्यालय प्रमुख के नाम से आया पत्र भी प्रस्तुत किए जाने से पहले उसी रजिस्टर में दर्ज होगा।",
    "upsssc-hi-2": "स्थापना अनुभाग सुधारे गए अवकाश लेखे के पीछे स्वीकृति आदेश लगाएगा। उस आदेश के बिना किया गया सुधार अधूरा माना जाएगा और उसी दिन संबंधित कर्मचारी को लौटाया जाएगा। सूची पर हस्ताक्षर से पहले अनुभाग अधिकारी चारों सुधारे खाते जाँचेंगे और जाँची सूची मई की फाइल के साथ रहेगी।",
    "rssb-en-1": "The district office will also collect the January statement of undisbursed pay. An office that has undisbursed pay shall state the amount, the employee code and the reason the amount was not paid. The amount shall be typed in rupees and shall not be rounded off. A nil statement shall be sent even when every employee has been paid, so that the district list is complete. Tehsil offices shall send the statement with the muster roll and shall not send it as a separate unreferenced letter. The clerk who receives the statement shall enter the date of receipt and shall place the statement with the January establishment file. If an employee code on the statement does not appear on the muster roll, the statement shall be returned for correction and the return shall be entered in the dak register. The officer in charge will see the consolidated undisbursed list on 08.02.2026 at 11:00 hours. Offices that have not sent the list by then shall be named in the review note. The review note shall be typed the same day and a copy sent to the divisional office. Staff shall keep the signed muster rolls in the almirah and shall not leave them on the dealing table overnight.",
    "rssb-en-2": "The pension clerk will also check that the last pay certificate is on each complete file. A file without that certificate shall be listed as incomplete even if the other papers are in order. The certificate shall show the last pay drawn, the date up to which pay was drawn, and the deductions still outstanding. Where a recovery is outstanding, the amount shall be written on the calculation sheet and shall not be adjusted without an order. The accounts section will return a calculation sheet that shows only a net figure. Pension papers of an employee who retired on 31.03.2026 shall be kept in a separate bundle because the qualifying service closes on that date. The clerk shall write the date of retirement on the bundle cover. A reminder sent to a subordinate office shall quote the employee code and the paper that is still awaited. The reminder shall be entered in the dispatch register on the day it is signed. If the awaited paper arrives, the date of receipt shall be written on the scrutiny list the same day. The officer in charge will not sign a forwarding letter until the scrutiny list shows that the service book, the nomination and the last pay certificate have all been checked.",
    "rssb-hi-1": "जिला कार्यालय जनवरी के अवितरित वेतन का विवरण भी मँगाएगा। जिस कार्यालय में वेतन अवितरित हो वह राशि, कर्मचारी कूट और भुगतान न होने का कारण बताए। राशि रुपये में टाइप की जाए और गोल न की जाए। जहाँ सभी कर्मचारियों को भुगतान हो चुका हो वहाँ भी शून्य विवरण भेजा जाए, ताकि जिला सूची पूरी रहे। तहसील कार्यालय विवरण मस्टर रोल के साथ भेजें और उसे बिना संदर्भ का अलग पत्र न बनाएँ। विवरण लेने वाला लिपिक प्राप्ति की तिथि दर्ज करेगा और विवरण जनवरी की स्थापना फाइल के साथ रखेगा। यदि विवरण का कर्मचारी कूट मस्टर रोल पर न मिले तो विवरण सुधार के लिए लौटाया जाए और वापसी डाक रजिस्टर में दर्ज हो। प्रभारी अधिकारी 08.02.2026 को 11:00 बजे समेकित अवितरित सूची देखेंगे। तब तक सूची न भेजने वाले कार्यालयों के नाम समीक्षा टिप्पणी में लिखे जाएँ। समीक्षा टिप्पणी उसी दिन टाइप हो और एक प्रति संभाग कार्यालय को भेजी जाए। कर्मचारी हस्ताक्षरित मस्टर रोल अलमारी में रखेंगे और रात भर संबंधित मेज पर नहीं छोड़ेंगे।",
    "rssb-hi-2": "पेंशन लिपिक यह भी जाँचेगा कि प्रत्येक पूर्ण फाइल पर अंतिम वेतन प्रमाण पत्र है। जिस फाइल पर वह प्रमाण पत्र न हो उसे अन्य कागज ठीक होने पर भी अधूरा लिखा जाए। प्रमाण पत्र में अंतिम आहरित वेतन, वह तिथि जिस तक वेतन आहरित हुआ और शेष कटौतियाँ दिखें। जहाँ वसूली शेष हो वहाँ राशि गणना पत्रक पर लिखी जाए और आदेश के बिना समायोजित न की जाए। लेखा अनुभाग ऐसा गणना पत्रक लौटाएगा जिस पर केवल शुद्ध राशि हो। 31.03.2026 को सेवानिवृत्त कर्मचारी के पेंशन कागज अलग बंडल में रखे जाएँ क्योंकि अर्हक सेवा उसी तिथि को बंद होती है। लिपिक बंडल के कवर पर सेवानिवृत्ति की तिथि लिखेगा। अधीनस्थ कार्यालय को भेजा गया अनुस्मारक कर्मचारी कूट और अभी प्रतीक्षित कागज का उल्लेख करेगा। अनुस्मारक हस्ताक्षर के दिन प्रेषण रजिस्टर में दर्ज हो। यदि प्रतीक्षित कागज आ जाए तो प्राप्ति की तिथि उसी दिन जाँच सूची पर लिखी जाए। सेवा पुस्तिका, नामांकन और अंतिम वेतन प्रमाण पत्र तीनों जाँच लिए गए, यह जाँच सूची पर दिखे बिना प्रभारी अधिकारी अग्रेषण पत्र पर हस्ताक्षर नहीं करेंगे।",
    "sci-en-1": "The listing section will also mark matters in which an earlier order has directed that the matter be listed on a fixed date. Such a matter shall be placed in the list even if a minor defect is pending, and the defect shall be noted for the court master. A matter adjourned on 05.03.2026 to 12.03.2026 shall be checked against the order sheet before the list is printed. If the order sheet shows a different date, the list shall follow the order sheet and the difference shall be reported. The printed list shall be compared with the signed list, and the comparison shall be initialled. Spare copies of the list shall be kept in the section and shall not be issued to counsel from the office copy.",
    "sci-en-2": "The paper-book clerk will keep a separate bundle of books that are waiting for a translation. The bundle shall be checked every morning, and a book whose translation has arrived shall be moved to the complete bundle the same day. Mentioning slips shall be numbered in the order they are received, and the number shall be written on the slip and in the register. A slip that does not state the ground for mentioning shall be returned to the counsel desk before 15:00 hours. The section shall not add a matter to the next day's list on an oral request. Any addition shall follow a written direction, and the direction shall be placed with the listing file.",
    "dhc-en-1": "The filing branch will also check that the petition states the provision of law and the valuation, where valuation is required. A petition that leaves the valuation blank shall be returned even if the court fee has been deposited. Re-filed petitions shall be entered with the original filing number and the date of re-filing. The branch shall not give a fresh filing number to a petition that was returned for a defect. Cause-list files shall be arranged in item order before they leave the branch. A file added after the list is printed shall be sent with a note signed by the dealing officer. The filing clerk shall keep that note with the day’s defect slips.",
    "dhc-en-2": "The judicial branch will keep the movement register open until the last file sent to a court room is entered. A file returned from court shall be checked for the order sheet before it is placed in the rack. If an order has been passed, the date of the next hearing shall be written on the cover the same day. Files that are reserved for judgment shall be listed separately and shall not be mixed with files awaiting hearing. The branch will send the list of reserved files to the officer in charge every Friday. A discrepancy between the cover and the order sheet shall be corrected before the file is listed again. The branch clerk shall sign the movement register before leaving the office. A file returned after 17:00 hours shall be entered the next morning with the date of that late return.",
    "patna-en-1": "The computer section will also keep a backup of the draft cause list before corrections are typed. The backup shall be named with the date of the list and shall not be overwritten. If a correction is later found wrong, the officer in charge may direct that the earlier draft be restored, and the restoration shall be written in the correction log. Uploaded orders shall be saved in the case folder with the date of upload. An order that fails to upload shall be reported before 17:00 hours, and the case number shall be written in the failure note. The operator shall not change the spelling of a party name unless the filing register shows the correct spelling. The correction log shall stay with the March file.",
    "patna-en-2": "The copying section will number each application in the order of receipt and will write that number on the first page of the application. An urgent application shall be marked urgent in the register and shall be taken up before ordinary applications received the same day. The page count used for the fee shall be the page count of the certified copy, not the page count of the request letter. If the record contains a map or a sealed cover, the operator shall not print it unless the order permitting the copy is on the file. Undelivered copies shall be checked every Monday, and a copy older than fifteen days shall be reported to the officer in charge. The delivery register shall show the date of delivery and the signature of the person who received the copy. A copy sent by post shall show the postal receipt number instead of a signature. Staff shall keep unused certified stationery in the copying almirah at the close of the day. The officer in charge will see the Monday list of undelivered copies before noon on that same Monday morning.",
    "patna-hi-1": "कंप्यूटर अनुभाग सुधार टाइप करने से पहले मसौदा वाद सूची की एक प्रति भी रखेगा। प्रति का नाम सूची की तिथि से रखा जाए और उसे मिटाया न जाए। यदि बाद में कोई सुधार गलत पाया जाए तो प्रभारी अधिकारी पहले वाला मसौदा बहाल करने का निदेश दे सकते हैं, और बहाली सुधार पंजिका में लिखी जाए। अपलोड किए गए आदेश वाद फोल्डर में अपलोड की तिथि के साथ सहेजे जाएँ। जो आदेश अपलोड न हो सके उसकी सूचना 17:00 बजे से पहले दी जाए और विफलता टिप्पणी में वाद संख्या लिखी जाए। ऑपरेटर पक्षकार के नाम की वर्तनी तब तक न बदले जब तक फाइलिंग रजिस्टर सही वर्तनी न दिखाए।",
    "patna-hi-2": "नकल अनुभाग प्रत्येक आवेदन को प्राप्ति के क्रम में संख्या देगा और वह संख्या आवेदन के पहले पृष्ठ पर लिखेगा। अत्यावश्यक आवेदन रजिस्टर में अत्यावश्यक अंकित हो और उसी दिन आए सामान्य आवेदनों से पहले लिया जाए। शुल्क के लिए पृष्ठ संख्या प्रमाणित प्रति की पृष्ठ संख्या होगी, अनुरोध पत्र की नहीं। यदि अभिलेख में मानचित्र या बंद लिफाफा हो तो आदेश फाइल पर हुए बिना ऑपरेटर उसे नहीं छापेगा। न दी गई प्रतियाँ प्रत्येक सोमवार जाँची जाएँ और पंद्रह दिन से पुरानी प्रति प्रभारी अधिकारी को बताई जाए। वितरण रजिस्टर में देने की तिथि और प्रति लेने वाले के हस्ताक्षर हों। डाक से भेजी गई प्रति पर हस्ताक्षर के स्थान पर डाक रसीद संख्या लिखी जाए। कर्मचारी दिन के अंत में बची प्रमाणित लेखन सामग्री नकल अलमारी में रखेंगे। जाँच के समय 4 दोबारा छपी प्रतियों की पर्चियाँ भी साथ रखी जाएँ।",
    "alld-en-1": "The review section will also keep a daily count of files received, files returned and files marked ready. The count shall be written in the diary before the section closes, and the diary shall be signed by the dealing hand. A file marked ready shall be sent to the listing section with the scrutiny note on top. The listing section shall acknowledge the file in the movement register. If a ready file is returned by the listing section, the reason shall be copied into the scrutiny register and the file shall be examined again. Translation defects shall be described by the annexure number, not only by the word translation. The section shall not accept a handwritten translation unless the filing section has marked it as filed. Staff on the scrutiny desk shall finish the files received up to noon before taking up files received later in the day, except urgent files.",
    "alld-en-2": "The section will keep signed judgments in the order of the case numbers after the copies are prepared. A judgment taken out for certification shall be entered in the movement slip with the time it left the almirah and the time it was returned. If a judgment is required by the court the same day, the copy work shall wait and the signed judgment shall be sent with the court officer. The request for the copy shall remain pending and shall be taken up when the judgment comes back. Staff shall not certify a copy from an unsigned draft. The certification stamp shall be applied only after the copy is compared with the signed judgment, page by page. A page that differs from the signed judgment shall be reprinted, and the spoiled page shall be cancelled and kept with the office note. The fortnightly statement shall show completed requests, pending requests and requests held for a mismatch, each in a separate column.",
    "bssc-en-1": "The receipt section will keep the enclosures of each letter with that letter and will not file an enclosure separately. If an enclosure is a cheque or a bank draft, the number and the amount shall be entered in the valuable register before the letter is marked to the branch. A cheque of Rs. 2,500 received on 09.01.2026 was entered in that register, and the entry shall be quoted if the letter is referred to again. Letters received by electronic mail and later printed shall be entered with the date of printing, and the printed copy shall be treated as the receipt copy. The clerk shall not mark a letter to a branch that is not named in the distribution list without the order of the branch officer. At the end of the week the section shall count the letters still unmarked and shall write that count in the weekly note. The weekly note may be submitted with the monthly statement.",
    "bssc-en-2": "The accounts branch will keep a voucher checklist with each bill. The checklist shall show the voucher number, the date and the amount, and the total of the checklist shall match the bill. A voucher without the signature of the officer who incurred the expenditure shall be kept back, and the bill shall not be sent until that voucher is signed or removed under a written order. The treasury objection, if any, shall be entered in the objection register with the date of the objection. A bill returned by the treasury shall be corrected within three working days. The clerk shall not change a voucher amount to make the bill total match. If the total is wrong, the bill shall be prepared again and the earlier draft cancelled. The cancelled draft shall be kept with the March file so that the correction can be checked later. The drawing officer will sign the checklist after the vouchers are counted.",
    "bssc-hi-1": "प्राप्ति अनुभाग प्रत्येक पत्र के संलग्नक उसी पत्र के साथ रखेगा और संलग्नक अलग से फाइल नहीं करेगा। यदि संलग्नक चेक या बैंक ड्राफ्ट हो तो पत्र शाखा को भेजे जाने से पहले उसकी संख्या और राशि मूल्यवान रजिस्टर में दर्ज हो। 09.01.2026 को मिला 2,500 रुपये का चेक उस रजिस्टर में दर्ज हुआ था, और पत्र का फिर उल्लेख होने पर वह प्रविष्टि बताई जाए। ई-मेल से आए और बाद में छापे गए पत्र छापने की तिथि के साथ दर्ज हों, और छपी प्रति प्राप्ति प्रति मानी जाए। लिपिक वितरण सूची में न लिखी शाखा को शाखा अधिकारी के आदेश के बिना पत्र अंकित नहीं करेगा। सप्ताह के अंत में अनुभाग अभी अंकित न हुए पत्र गिनेगा और वह गिनती साप्ताहिक टिप्पणी में लिखेगा। साप्ताहिक टिप्पणी मासिक विवरण के साथ प्रस्तुत की जा सकती है।",
    "bssc-hi-2": "लेखा शाखा प्रत्येक बिल के साथ वाउचर जाँच सूची रखेगी। सूची में वाउचर संख्या, तिथि और राशि हो, और सूची का योग बिल से मिले। जिस वाउचर पर व्यय करने वाले अधिकारी के हस्ताक्षर न हों उसे रोक लिया जाए, और वह वाउचर हस्ताक्षरित होने या लिखित आदेश से हटाए जाने तक बिल न भेजा जाए। कोषागार की आपत्ति, यदि कोई हो, आपत्ति की तिथि के साथ आपत्ति रजिस्टर में दर्ज हो। कोषागार से लौटा बिल तीन कार्य दिवस में सुधारा जाए। लिपिक बिल का योग मिलाने के लिए वाउचर की राशि नहीं बदलेगा। यदि योग गलत हो तो बिल फिर तैयार किया जाए और पहला मसौदा रद्द किया जाए। रद्द मसौदा मार्च की फाइल के साथ रखा जाए ताकि सुधार बाद में जाँचा जा सके। जाँच सूची पर आहरण अधिकारी के हस्ताक्षर बिल भेजे जाने से पहले होंगे।",
}


def fill_to_minimum(paper_id: str, text: str, minimum: int) -> str:
    extra = EXTEND.get(paper_id, "")
    if extra:
        text = f"{text} {extra}"
    return " ".join(text.split())


def main() -> None:
    problems: list[str] = []
    for (preset, lang), minimum in MIN_WORDS.items():
        papers = PAPERS.get(preset, {}).get(lang, [])
        if len(papers) < 2:
            problems.append(f"{preset} {lang}: need 2 papers, got {len(papers)}")
        filled = []
        for paper_id, title, text in papers:
            text = fill_to_minimum(paper_id, text, minimum)
            n = words(text)
            if n < minimum:
                problems.append(f"{paper_id}: {n} words, need {minimum}")
            if lang == "hindi" and any(ch.isascii() and ch.isalpha() for ch in text):
                # Allow digits and punctuation; flag Latin letters.
                latin = "".join(ch for ch in text if ("A" <= ch <= "Z") or ("a" <= ch <= "z"))
                if latin:
                    problems.append(f"{paper_id}: Latin letters in Hindi paper: {latin[:40]}")
            filled.append((paper_id, title, text))
        PAPERS[preset][lang] = filled
    if problems:
        raise SystemExit("\n".join(problems))

    lines = [
        "/** Original sample papers for exams added after the shared SSC bank.",
        " * Generated by scripts/gen-exam-samples.py. Not copied from any notice. */",
        "",
        "export type SamplePaper = {",
        "  id: string",
        "  title: string",
        "  lang: 'english' | 'hindi'",
        "  text: string",
        "  wordCount: number",
        "}",
        "",
        "export const EXAM_SAMPLE_PAPERS: Record<string, Partial<Record<'english' | 'hindi', SamplePaper[]>>> = {",
    ]
    for preset, by_lang in PAPERS.items():
        lines.append(f"  {preset!r}: {{")
        for lang, papers in by_lang.items():
            lines.append(f"    {lang}: [")
            for paper_id, title, text in papers:
                n = words(text)
                lines.append("      {")
                lines.append(f"        id: {paper_id!r},")
                lines.append(f"        title: {title!r},")
                lines.append(f"        lang: {lang!r},")
                lines.append(f"        text: {text!r},")
                lines.append(f"        wordCount: {n},")
                lines.append("      },")
            lines.append("    ],")
        lines.append("  },")
    lines.append("}")
    lines.append("")
    lines.append("export function pickSamplePaper(")
    lines.append("  presetId: string,")
    lines.append("  lang: 'english' | 'hindi',")
    lines.append("): SamplePaper | null {")
    lines.append("  const papers = EXAM_SAMPLE_PAPERS[presetId]?.[lang]")
    lines.append("  if (!papers || papers.length === 0) return null")
    lines.append("  return papers[Math.floor(Math.random() * papers.length)] ?? papers[0]")
    lines.append("}")
    lines.append("")
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {OUT}")
    for (preset, lang), minimum in MIN_WORDS.items():
        counts = [words(p[2]) for p in PAPERS[preset][lang]]
        print(f"{preset} {lang}: {counts} (min {minimum})")


if __name__ == "__main__":
    main()
