#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Stage 4F (GĐ 2): High-Confidence THCS/TS10 Stress Lexicon, Suffix Rules & Underlined Sound Verifier."""
from __future__ import annotations
from typing import Any
import re

# Format: word -> (primary_stress_syllable_1based, ipa_string)
STRESS_LEXICON: dict[str, tuple[int, str]] = {
    # Classic TS10 & An Giang / Ha Noi / Bac Ninh / HCM traps
    "hurricane": (1, "/ˈhʌrɪkeɪn/"), "disaster": (2, "/dɪˈzɑːstər/"), "tornado": (2, "/tɔːˈneɪdəʊ/"),
    "volcano": (2, "/vɒlˈkeɪnəʊ/"), "garbage": (1, "/ˈɡɑːbɪdʒ/"), "standard": (1, "/ˈstændəd/"),
    "suggest": (2, "/səˈdʒest/"), "lunar": (1, "/ˈluːnər/"), "character": (1, "/ˈkærəktər/"),
    "suddenly": (1, "/ˈsʌdənli/"), "engineer": (3, "/ˌendʒɪˈnɪər/"), "regular": (1, "/ˈreɡjələr/"),
    "biology": (2, "/baɪˈɒlədʒi/"), "community": (2, "/kəˈmjuːnəti/"), "emotional": (2, "/ɪˈməʊʃənl/"),
    "recognition": (3, "/ˌrekəɡˈnɪʃn/"), "honesty": (1, "/ˈɒnəsti/"), "honour": (1, "/ˈɒnər/"),
    "honor": (1, "/ˈɒnər/"), "holography": (2, "/hɒˈlɒɡrəfi/"), "exhausted": (2, "/ɪɡˈzɔːstɪd/"),
    "distraction": (2, "/dɪˈstrækʃn/"), "campus": (1, "/ˈkæmpəs/"), "anniversary": (3, "/ˌænɪˈvɜːsəri/"),
    "performance": (2, "/pəˈfɔːməns/"), "biodiversity": (4, "/ˌbaɪəʊdaɪˈvɜːsəti/"),
    "sustainable": (2, "/səˈsteɪnəbl/"), "itinerary": (2, "/aɪˈtɪnərəri/"), "destination": (3, "/ˌdestɪˈneɪʃn/"),
    "majestic": (2, "/məˈdʒestɪk/"), "paradise": (1, "/ˈpærədaɪs/"), "environment": (2, "/ɪnˈvaɪrənmənt/"),
    "pollution": (2, "/pəˈluːʃn/"), "pollute": (2, "/pəˈluːt/"), "energy": (1, "/ˈenədʒi/"),
    "nuclear": (1, "/ˈnjuːkliər/"), "electricity": (3, "/ɪˌlekˈtrɪsəti/"), "television": (1, "/ˈtelɪvɪʒn/"),
    "education": (3, "/ˌedʒuˈkeɪʃn/"), "specialist": (1, "/ˈspeʃəlɪst/"), "maintenance": (1, "/ˈmeɪntənəns/"),
    "equipment": (2, "/ɪˈkwɪpmənt/"), "magazine": (3, "/ˌmæɡəˈziːn/"), "supermarket": (1, "/ˈsuːpəmɑːkɪt/"),
    "customer": (1, "/ˈkʌstəmər/"), "assistant": (2, "/əˈsɪstənt/"), "manager": (1, "/ˈmænɪdʒər/"),
    "committee": (2, "/kəˈmɪti/"), "stadium": (1, "/ˈsteɪdiəm/"), "wedding": (1, "/ˈwedɪŋ/"),
    "celebrate": (1, "/ˈselɪbreɪt/"), "traditional": (2, "/trəˈdɪʃənl/"), "tradition": (2, "/trəˈdɪʃn/"),
    "generation": (3, "/ˌdʒenəˈreɪʃn/"), "structure": (1, "/ˈstrʌktʃər/"), "preserve": (2, "/prɪˈzɜːv/"),
    "attractive": (2, "/əˈtræktɪv/"), "attract": (2, "/əˈtrækt/"), "atmosphere": (1, "/ˈætməsfɪər/"),
    "skillful": (1, "/ˈskɪlfl/"), "opportunity": (3, "/ˌɒpəˈtjuːnəti/"), "volunteer": (3, "/ˌvɒlənˈtɪər/"),
    "guarantee": (3, "/ˌɡærənˈtiː/"), "employee": (3, "/ɪmˈplɔɪiː/"), "refugee": (3, "/ˌrefjuˈdʒiː/"),
    "vietnamese": (3, "/ˌvjetnəˈmiːz/"), "japanese": (3, "/ˌdʒæpəˈniːz/"), "chinese": (2, "/ˌtʃaɪˈniːz/"),
    "afternoon": (3, "/ˌɑːftəˈnuːn/"), "understand": (3, "/ˌʌndəˈstænd/"), "recommend": (3, "/ˌrekəˈmend/"),
    "entertain": (3, "/ˌentəˈteɪn/"), "introduce": (3, "/ˌɪntrəˈdjuːs/"), "represent": (3, "/ˌreprɪˈzent/"),
    "disappear": (3, "/ˌdɪsəˈpɪər/"), "picturesque": (3, "/ˌpɪktʃəˈresk/"), "unique": (2, "/juˈniːk/"),
    "antique": (2, "/ænˈtiːk/"), "technique": (2, "/tekˈniːk/"), "boutique": (2, "/buːˈtiːk/"),
    "police": (2, "/pəˈliːs/"), "machine": (2, "/məˈʃiːn/"), "routine": (2, "/ruːˈtiːn/"),
    "hotel": (2, "/həʊˈtel/"), "canal": (2, "/kəˈnæl/"), "bamboo": (2, "/bæmˈbuː/"),
    "balloon": (2, "/bəˈluːn/"), "cartoon": (2, "/kɑːˈtuːn/"), "shampoo": (2, "/ʃæmˈpuː/"),
    "tattoo": (2, "/təˈtuː/"), "canoe": (2, "/kəˈnuː/"), "career": (2, "/kəˈrɪər/"),
    # 2-syllable common verbs/adjectives (stress 2) vs nouns/adjectives (stress 1)
    "advice": (2, "/ədˈvaɪs/"), "advise": (2, "/ədˈvaɪz/"), "decide": (2, "/dɪˈsaɪd/"),
    "prefer": (2, "/prɪˈfɜːr/"), "prepare": (2, "/prɪˈpeər/"), "prevent": (2, "/prɪˈvent/"),
    "protect": (2, "/prəˈtekt/"), "provide": (2, "/prəˈvaɪd/"), "receive": (2, "/rɪˈsiːv/"),
    "reduce": (2, "/rɪˈdjuːs/"), "refuse": (2, "/rɪˈfjuːz/"), "relax": (2, "/rɪˈlæks/"),
    "remember": (2, "/rɪˈmembər/"), "remind": (2, "/rɪˈmaɪnd/"), "repeat": (2, "/rɪˈpiːt/"),
    "reply": (2, "/rɪˈplaɪ/"), "report": (2, "/rɪˈpɔːt/"), "require": (2, "/rɪˈkwaɪər/"),
    "respect": (2, "/rɪˈspekt/"), "respond": (2, "/rɪˈspɒnd/"), "result": (2, "/rɪˈzʌlt/"),
    "return": (2, "/rɪˈtɜːn/"), "review": (2, "/rɪˈvjuː/"), "revise": (2, "/rɪˈvaɪz/"),
    "reward": (2, "/rɪˈwɔːd/"), "destroy": (2, "/dɪˈstrɔɪ/"), "develop": (2, "/dɪˈveləp/"),
    "discover": (2, "/dɪˈskʌvər/"), "discuss": (2, "/dɪˈskʌs/"), "divide": (2, "/dɪˈvaɪd/"),
    "enjoy": (2, "/ɪnˈdʒɔɪ/"), "enough": (2, "/ɪˈnʌf/"), "escape": (2, "/ɪˈskeɪp/"),
    "event": (2, "/ɪˈvent/"), "exam": (2, "/ɪɡˈzæm/"), "example": (2, "/ɪɡˈzɑːmpl/"),
    "except": (2, "/ɪkˈsept/"), "exchange": (2, "/ɪksˈtʃeɪndʒ/"), "excite": (2, "/ɪkˈsaɪt/"),
    "exist": (2, "/ɪɡˈzɪst/"), "expect": (2, "/ɪkˈspekt/"), "expense": (2, "/ɪkˈspens/"),
    "explain": (2, "/ɪkˈspleɪn/"), "explore": (2, "/ɪkˈsplɔːr/"), "express": (2, "/ɪkˈspres/"),
    "extend": (2, "/ɪkˈstend/"), "forget": (2, "/fəˈɡet/"), "forgive": (2, "/fəˈɡɪv/"),
    "impress": (2, "/ɪmˈpres/"), "improve": (2, "/ɪmˈpruːv/"), "include": (2, "/ɪnˈkluːd/"),
    "inform": (2, "/ɪnˈfɔːm/"), "insist": (2, "/ɪnˈsɪst/"), "inspire": (2, "/ɪnˈspaɪər/"),
    "install": (2, "/ɪnˈstɔːl/"), "instead": (2, "/ɪnˈsted/"), "instruct": (2, "/ɪnˈstrʌkt/"),
    "intend": (2, "/ɪnˈtend/"), "invent": (2, "/ɪnˈvent/"), "invite": (2, "/ɪnˈvaɪt/"),
    "involve": (2, "/ɪnˈvɒlv/"), "obey": (2, "/əˈbeɪ/"), "occur": (2, "/əˈkɜːr/"),
    "collect": (2, "/kəˈlekt/"), "combine": (2, "/kəmˈbaɪn/"), "compare": (2, "/kəmˈpeər/"),
    "compete": (2, "/kəmˈpiːt/"), "complain": (2, "/kəmˈpleɪn/"), "complete": (2, "/kəmˈpliːt/"),
    "compose": (2, "/kəmˈpəʊz/"), "concern": (2, "/kənˈsɜːn/"), "conclude": (2, "/kənˈkluːd/"),
    "confirm": (2, "/kənˈfɜːm/"), "confuse": (2, "/kənˈfjuːz/"), "connect": (2, "/kəˈnekt/"),
    "consider": (2, "/kənˈsɪdər/"), "consist": (2, "/kənˈsɪst/"), "consume": (2, "/kənˈsjuːm/"),
    "contain": (2, "/kənˈteɪn/"), "continue": (2, "/kənˈtɪnjuː/"), "control": (2, "/kənˈtrəʊl/"),
    "convince": (2, "/kənˈvɪns/"), "correct": (2, "/kəˈrekt/"), "create": (2, "/kriˈeɪt/"),
    "depend": (2, "/dɪˈpend/"), "describe": (2, "/dɪˈskraɪb/"), "design": (2, "/dɪˈzaɪn/"),
    "desire": (2, "/dɪˈzaɪər/"), "produce": (2, "/prəˈdjuːs/"), "promote": (2, "/prəˈməʊt/"),
    "pronounce": (2, "/prəˈnaʊns/"), "propose": (2, "/prəˈpəʊz/"), "succeed": (2, "/səkˈsiːd/"),
    "supply": (2, "/səˈplaɪ/"), "support": (2, "/səˈpɔːt/"), "suppose": (2, "/səˈpəʊz/"),
    "surprise": (2, "/səˈpraɪz/"), "survive": (2, "/səˈvaɪv/"), "attend": (2, "/əˈtend/"),
    "attempt": (2, "/əˈtempt/"), "arrange": (2, "/əˈreɪndʒ/"), "arrive": (2, "/əˈraɪv/"),
    "avoid": (2, "/əˈvɔɪd/"), "award": (2, "/əˈwɔːd/"), "aware": (2, "/əˈweər/"),
    "become": (2, "/bɪˈkʌm/"), "begin": (2, "/bɪˈɡɪn/"), "behave": (2, "/bɪˈheɪv/"),
    "believe": (2, "/bɪˈliːv/"), "belong": (2, "/bɪˈlɒŋ/"), "persuade": (2, "/pəˈsweɪd/"),
    "perform": (2, "/pəˈfɔːm/"), "perhaps": (2, "/pəˈhæps/"), "percent": (2, "/pəˈsent/"),
    "delay": (2, "/dɪˈleɪ/"), "delete": (2, "/dɪˈliːt/"), "deliver": (2, "/dɪˈlɪvər/"),
    "demand": (2, "/dɪˈmɑːnd/"), "deny": (2, "/dɪˈnaɪ/"), "depart": (2, "/dɪˈpɑːt/"),
    "deserve": (2, "/dɪˈzɜːv/"), "detect": (2, "/dɪˈtekt/"), "determine": (2, "/dɪˈtɜːmɪn/"),
    "direct": (2, "/daɪˈrekt/"), "disease": (2, "/dɪˈziːz/"), "display": (2, "/dɪˈspleɪ/"),
    "donate": (2, "/dəʊˈneɪt/"), "employ": (2, "/ɪmˈplɔɪ/"), "enable": (2, "/ɪˈneɪbl/"),
    "encourage": (2, "/ɪnˈkʌrɪdʒ/"), "engage": (2, "/ɪnˈɡeɪdʒ/"), "enhance": (2, "/ɪnˈhɑːns/"),
    "ensure": (2, "/ɪnˈʃʊər/"), "establish": (2, "/ɪˈstæblɪʃ/"), "examine": (2, "/ɪɡˈzæmɪn/"),
    "familiar": (2, "/fəˈmɪliər/"), "fantastic": (2, "/fænˈtæstɪk/"), "important": (2, "/ɪmˈpɔːtnt/"),
    "impossible": (2, "/ɪmˈpɒsəbl/"), "incredible": (2, "/ɪnˈkredəbl/"), "independent": (3, "/ˌɪndɪˈpendənt/"),
    "industrial": (2, "/ɪnˈdʌstriəl/"), "influence": (1, "/ˈɪnfluəns/"), "ingredient": (2, "/ɪnˈɡriːdiənt/"),
    "intelligent": (2, "/ɪnˈtelɪdʒənt/"), "international": (3, "/ˌɪntəˈnæʃnəl/"), "material": (2, "/məˈtɪəriəl/"),
    "mechanic": (2, "/məˈkænɪk/"), "memorable": (1, "/ˈmemərəbl/"), "mysterious": (2, "/mɪˈstɪəriəs/"),
    "national": (1, "/ˈnæʃnəl/"), "natural": (1, "/ˈnætʃrəl/"), "necessary": (1, "/ˈnesəsəri/"),
    "negative": (1, "/ˈneɡətɪv/"), "official": (2, "/əˈfɪʃl/"), "original": (2, "/əˈrɪdʒənl/"),
    "particular": (2, "/pəˈtɪkjələr/"), "peaceful": (1, "/ˈpiːsfl/"), "personal": (1, "/ˈpɜːsənl/"),
    "photograph": (1, "/ˈfəʊtəɡrɑːf/"), "photographer": (2, "/fəˈtɒɡrəfər/"), "photographic": (3, "/ˌfəʊtəˈɡræfɪk/"),
    "physical": (1, "/ˈfɪzɪkl/"), "political": (2, "/pəˈlɪtɪkl/"), "popular": (1, "/ˈpɒpjələr/"),
    "positive": (1, "/ˈpɒzətɪv/"), "possible": (1, "/ˈpɒsəbl/"), "practical": (1, "/ˈpræktɪkl/"),
    "professional": (2, "/prəˈfeʃənl/"), "professor": (2, "/prəˈfesər/"), "quality": (1, "/ˈkwɒləti/"),
    "quantity": (1, "/ˈkwɒntəti/"), "question": (1, "/ˈkwestʃən/"), "recognize": (1, "/ˈrekəɡnaɪz/"),
    "religious": (2, "/rɪˈlɪdʒəs/"), "remarkable": (2, "/rɪˈmɑːkəbl/"), "republic": (2, "/rɪˈpʌblɪk/"),
    "responsible": (2, "/rɪˈspɒnsəbl/"), "restaurant": (1, "/ˈrestrɒnt/"), "romantic": (2, "/rəʊˈmæntɪk/"),
    "schedule": (1, "/ˈʃedjuːl/"), "scholarship": (1, "/ˈskɒləʃɪp/"), "scientific": (3, "/ˌsaɪənˈtɪfɪk/"),
    "scientist": (1, "/ˈsaɪəntɪst/"), "secretary": (1, "/ˈsekrətri/"), "security": (2, "/sɪˈkjʊərəti/"),
    "sensitive": (1, "/ˈsensətɪv/"), "separate": (1, "/ˈseprət/"), "serious": (1, "/ˈsɪəriəs/"),
    "service": (1, "/ˈsɜːvɪs/"), "several": (1, "/ˈsevrəl/"), "significant": (2, "/sɪɡˈnɪfɪkənt/"),
    "similar": (1, "/ˈsɪmələr/"), "simple": (1, "/ˈsɪmpl/"), "society": (2, "/səˈsaɪəti/"),
    "special": (1, "/ˈspeʃl/"), "specific": (2, "/spəˈsɪfɪk/"), "spectacular": (2, "/spekˈtækjələr/"),
    "student": (1, "/ˈstjuːdnt/"), "subject": (1, "/ˈsʌbdʒɪkt/"), "successful": (2, "/səkˈsesfl/"),
    "suitable": (1, "/ˈsuːtəbl/"), "summary": (1, "/ˈsʌməri/"), "surface": (1, "/ˈsɜːfɪs/"),
    "symbol": (1, "/ˈsɪmbl/"), "sympathy": (1, "/ˈsɪmpəθi/"), "system": (1, "/ˈsɪstəm/"),
    "technical": (1, "/ˈteknɪkl/"), "technology": (2, "/tekˈnɒlədʒi/"), "teenager": (1, "/ˈtiːneɪdʒər/"),
    "telephone": (1, "/ˈtelɪfəʊn/"), "temperature": (1, "/ˈtemprətʃər/"), "terrible": (1, "/ˈterəbl/"),
    "theater": (1, "/ˈθɪətər/"), "theatre": (1, "/ˈθɪətər/"), "theory": (1, "/ˈθɪəri/"),
    "together": (2, "/təˈɡeðər/"), "tomorrow": (2, "/təˈmɒrəʊ/"), "tourism": (1, "/ˈtʊərɪzəm/"),
    "tourist": (1, "/ˈtʊərɪst/"), "traffic": (1, "/ˈtræfɪk/"), "tragedy": (1, "/ˈtrædʒədi/"),
    "travel": (1, "/ˈtrævl/"), "treasure": (1, "/ˈtreʒər/"), "tropical": (1, "/ˈtrɒpɪkl/"),
    "typical": (1, "/ˈtɪpɪkl/"), "umbrella": (2, "/ʌmˈbrelə/"), "uniform": (1, "/ˈjuːnɪfɔːm/"),
    "universe": (1, "/ˈjuːnɪvɜːs/"), "university": (3, "/ˌjuːnɪˈvɜːsəti/"), "unusual": (2, "/ʌnˈjuːʒuəl/"),
    "urban": (1, "/ˈɜːbən/"), "urgent": (1, "/ˈɜːdʒənt/"), "useful": (1, "/ˈjuːsfl/"),
    "vacation": (2, "/vəˈkeɪʃn/"), "valuable": (1, "/ˈvæljuəbl/"), "variety": (2, "/vəˈraɪəti/"),
    "various": (1, "/ˈveəriəs/"), "vegetable": (1, "/ˈvedʒtəbl/"), "vehicle": (1, "/ˈviːəkl/"),
    "victory": (1, "/ˈvɪktəri/"), "video": (1, "/ˈvɪdiəʊ/"), "village": (1, "/ˈvɪlɪdʒ/"),
    "violence": (1, "/ˈvaɪələns/"), "virtual": (1, "/ˈvɜːtʃuəl/"), "visible": (1, "/ˈvɪzəbl/"),
    "vision": (1, "/ˈvɪʒn/"), "visit": (1, "/ˈvɪzɪt/"), "visitor": (1, "/ˈvɪzɪtər/"),
    "vocabulary": (2, "/vəˈkæbjələri/"), "weather": (1, "/ˈweðər/"), "website": (1, "/ˈwebsaɪt/"),
    "welcome": (1, "/ˈwelkəm/"), "western": (1, "/ˈwestən/"), "whisper": (1, "/ˈwɪspər/"),
    "wonderful": (1, "/ˈwʌndəfl/"), "worker": (1, "/ˈwɜːkər/"), "workshop": (1, "/ˈwɜːkʃɒp/"),
    "worry": (1, "/ˈwʌri/"), "worthy": (1, "/ˈwɜːði/"), "writer": (1, "/ˈraɪtər/"),
    "yesterday": (1, "/ˈjestədeɪ/"),
    # Common 2-syllable nouns/adjectives (stress 1)
    "nature": (1, "/ˈneɪtʃər/"), "culture": (1, "/ˈkʌltʃər/"), "future": (1, "/ˈfjuːtʃər/"),
    "picture": (1, "/ˈpɪktʃər/"), "teacher": (1, "/ˈtiːtʃər/"), "doctor": (1, "/ˈdɒktər/"),
    "father": (1, "/ˈfɑːðər/"), "mother": (1, "/ˈmʌðər/"), "brother": (1, "/ˈbrʌðər/"),
    "sister": (1, "/ˈsɪstər/"), "market": (1, "/ˈmɑːkɪt/"), "garden": (1, "/ˈɡɑːdn/"),
    "paper": (1, "/ˈpeɪpər/"), "water": (1, "/ˈwɔːtər/"), "winter": (1, "/ˈwɪntər/"),
    "summer": (1, "/ˈsʌmər/"), "autumn": (1, "/ˈɔːtəm/"), "season": (1, "/ˈsiːzn/"),
    "reason": (1, "/ˈriːzn/"), "lesson": (1, "/ˈlesn/"), "person": (1, "/ˈpɜːsn/"),
    "nation": (1, "/ˈneɪʃn/"), "station": (1, "/ˈsteɪʃn/"), "action": (1, "/ˈækʃn/"),
    "fashion": (1, "/ˈfæʃn/"), "passion": (1, "/ˈpæʃn/"), "mountain": (1, "/ˈmaʊntən/"),
    "fountain": (1, "/ˈfaʊntən/"), "curtain": (1, "/ˈkɜːtn/"), "certain": (1, "/ˈsɜːtn/"),
    "modern": (1, "/ˈmɒdn/"), "common": (1, "/ˈkɒmən/"), "famous": (1, "/ˈfeɪməs/"),
    "nervous": (1, "/ˈnɜːvəs/"), "happy": (1, "/ˈhæpi/"), "lucky": (1, "/ˈlʌki/"),
    "heavy": (1, "/ˈhevi/"), "ready": (1, "/ˈredi/"), "study": (1, "/ˈstʌdi/"),
    "hobby": (1, "/ˈhɒbi/"), "habit": (1, "/ˈhæbɪt/"), "planet": (1, "/ˈplænɪt/"),
    "forest": (1, "/ˈfɒrɪst/"), "island": (1, "/ˈaɪlənd/"), "river": (1, "/ˈrɪvər/"),
    "city": (1, "/ˈsɪti/"), "country": (1, "/ˈkʌntri/"), "festival": (1, "/ˈfestɪvl/"),
    "holiday": (1, "/ˈhɒlədeɪ/"), "hospital": (1, "/ˈhɒspɪtl/"), "history": (1, "/ˈhɪstri/"),
    "memory": (1, "/ˈmeməri/"), "factory": (1, "/ˈfæktri/"), "family": (1, "/ˈfæməli/"),
    "animal": (1, "/ˈænɪml/"), "capital": (1, "/ˈkæpɪtl/"), "digital": (1, "/ˈdɪdʒɪtl/"),
    "medical": (1, "/ˈmedɪkl/"), "musical": (1, "/ˈmjuːzɪkl/"), "chemical": (1, "/ˈkemɪkl/"),
}

SILENT_H_WORDS = {"honest", "honesty", "honour", "honor", "honourable", "honorable", "hour", "hourly", "heir", "heiress", "exhaust", "exhausted", "exhausting", "exhibit", "exhibition", "vehicle", "ghost", "rhythm", "rhino", "rhinoceros", "shepherd", "ghastly"}
CH_K_WORDS = {"character", "characteristic", "chemistry", "chemical", "chemist", "school", "scholar", "scholarship", "stomach", "headache", "toothache", "backache", "ache", "mechanic", "mechanical", "architect", "architecture", "technology", "technical", "technique", "chaos", "chaotic", "chorus", "choir", "christmas", "orchestra", "schedule", "anchor", "echo", "monarch", "psychology", "archive", "chronic"}
CH_SH_WORDS = {"machine", "machinery", "chef", "brochure", "champagne", "mustache", "moustache", "parachute", "chauffeur", "chic", "chandelier", "charade", "chevron", "cache", "cliche"}
TH_VOICED_WORDS = {"this", "that", "these", "those", "the", "they", "them", "their", "theirs", "there", "then", "than", "though", "although", "father", "mother", "brother", "weather", "feather", "leather", "together", "gather", "other", "another", "either", "neither", "rather", "breathe", "bathe", "clothe", "clothes", "smooth", "southern", "northern", "worthy", "within", "without", "bother", "further", "farther", "whether"}
TH_VOICELESS_WORDS = {"think", "thank", "thing", "thin", "thick", "three", "third", "thousand", "throw", "through", "threat", "threaten", "throat", "theme", "theory", "therapy", "theater", "theatre", "thumb", "thunder", "thursday", "both", "bath", "path", "math", "mathematics", "mouth", "south", "north", "earth", "birth", "birthday", "worth", "health", "healthy", "wealth", "wealthy", "breath", "death", "faith", "truth", "youth", "growth", "strength", "length", "width", "depth", "warmth", "month", "cloth", "tooth", "teeth", "author", "athlete", "method", "nothing", "anything", "something", "everything", "bathroom", "marathon", "sympathy", "cathedral", "authentic", "enthusiastic", "thirteen", "thirty", "thirsty"}
I_SHORT_WORDS = {"trip", "river", "city", "live", "give", "finish", "visit", "village", "picture", "listen", "minute", "ticket", "dinner", "winner", "winter", "window", "silver", "simple", "single", "sister", "build", "busy", "guitar", "skill", "still", "fill", "hill", "kill", "mill", "pill", "will", "big", "dig", "pig", "sit", "fit", "hit", "bit", "kid", "did", "hid", "rid", "ship", "slip", "skip", "swim", "thin", "win", "wish", "dish", "fish", "rich", "which", "milk", "silk", "pink", "sink", "think", "drink", "bring", "ring", "sing", "king", "wing", "thing", "spring", "string", "history", "limit", "habit", "spirit", "critic", "clinic", "public", "music", "basic", "classic", "comic", "picnic", "plastic", "traffic", "magic", "logic", "topic", "ethnic", "victim", "system", "rhythm", "symbol", "typical", "physical", "digital"}
I_LONG_WORDS = {"life", "like", "line", "time", "fine", "five", "nine", "nice", "rice", "price", "slice", "twice", "advice", "device", "white", "write", "quite", "kite", "bite", "site", "side", "wide", "ride", "hide", "guide", "pride", "bride", "slide", "inside", "outside", "beside", "decide", "provide", "divide", "arrive", "drive", "alive", "survive", "knife", "wife", "smile", "mile", "while", "style", "file", "pile", "tile", "wild", "mild", "child", "find", "kind", "mind", "blind", "behind", "remind", "climb", "sign", "design", "high", "night", "light", "right", "might", "sight", "fight", "flight", "bright", "fright", "delight", "tonight", "island", "silent", "pilot", "tiger", "spider", "climate", "private", "library", "primary", "final", "title", "vital", "iron", "icon", "idea", "ideal", "item", "quiet", "diet", "giant", "science", "bicycle", "invite", "polite", "excite", "online", "combine", "define", "decline", "shine", "mine", "wine", "pine", "pipe", "ripe", "wipe", "prize", "size", "wise", "rise", "advise", "surprise", "realize", "organize", "recognize", "apologize", "advertise", "exercise", "paradise", "identify", "simplify"}

_CLEAN_WORD_RX = re.compile(r"[^a-z]")


def _clean_word(raw: str) -> str:
    return _CLEAN_WORD_RX.sub("", re.sub(r"</?u>", "", str(raw or ""), flags=re.I).strip().lower())


def _estimate_syllables(word: str) -> int:
    w = _clean_word(word)
    if not w:
        return 0
    if len(w) <= 3:
        return 1
    w2 = re.sub(r"(?:[^laeiouy]es|ed|[^laeiouy]e)$", "", w)
    w2 = re.sub(r"^y", "", w2)
    groups = re.findall(r"[aeiouy]{1,2}", w2)
    return max(1, len(groups))


def lookup_word_stress(word_raw: str) -> tuple[int, str, str] | None:
    """Return (stress_pos_1based, ipa_or_hint, confidence_source) if HIGH-confidence, else None."""
    w = _clean_word(word_raw)
    if not w or len(w) < 3:
        return None
    if w in STRESS_LEXICON:
        pos, ipa = STRESS_LEXICON[w]
        return pos, ipa, "lexicon"

    syl = _estimate_syllables(w)
    if syl < 2:
        return None
    # Deterministic suffix rules ONLY on unambiguous suffixes
    if re.search(r"(?:ee|eer|ese|ette|esque|oo|oon|ique)$", w) and w not in ("coffee", "committee", "toffee"):
        return syl, f"/{w} (âm {syl})/", "suffix_on"
    if re.search(r"(?:tion|sion|ic|ics|ian|ial|ious|eous)$", w) and w not in ("television", "catholic", "politic", "politics", "arabic", "lunatic", "heretic"):
        return max(1, syl - 1), f"/{w} (âm {max(1, syl - 1)})/", "suffix_before1"
    if syl >= 3 and re.search(r"(?:logy|graphy|metry|sophy)$", w):
        return max(1, syl - 2), f"/{w} (âm {max(1, syl - 2)})/", "suffix_before2"
    return None


def classify_underlined_sound(opt_html: str) -> tuple[str, str] | None:
    """Return (sound_ipa, rule_group) for high-confidence underlined traps (h, ch, th, i)."""
    m = re.search(r"<u>([^<]{1,4})</u>", str(opt_html or ""), re.IGNORECASE)
    if not m:
        return None
    u_seg = m.group(1).strip().lower()
    w = _clean_word(opt_html)
    if not w:
        return None
    if u_seg == "h":
        return ("/∅/ (âm câm)", "h") if w in SILENT_H_WORDS else ("/h/", "h")
    if u_seg == "ch":
        if w in CH_K_WORDS:
            return ("/k/", "ch")
        if w in CH_SH_WORDS:
            return ("/ʃ/", "ch")
        return ("/tʃ/", "ch")
    if u_seg == "th":
        if w in TH_VOICED_WORDS:
            return ("/ð/", "th")
        if w in TH_VOICELESS_WORDS:
            return ("/θ/", "th")
        return None
    if u_seg == "i":
        if w in I_SHORT_WORDS:
            return ("/ɪ/", "i")
        if w in I_LONG_WORDS:
            return ("/aɪ/", "i")
        return None
    return None


def verify_stress_and_phonetics_lexicon(questions: list[Any]) -> dict[str, Any]:
    """Deterministically verify Topic 02 (Stress) & Topic 01 (h/ch/th/i traps).
    ONLY overrides AI when ALL 4 options are high-confidence and form an exact 3-vs-1 split!"""
    stress_fixed = 0
    vowel_fixed = 0
    verified_ids: set[str] = set()

    for q in questions:
        tid = getattr(q, "ts10_topic", "")
        opts = getattr(q, "options", None) or {}
        if not isinstance(opts, dict) or not all(k in opts for k in ("A", "B", "C", "D")):
            continue
        vals = [str(opts[k]) for k in ("A", "B", "C", "D")]
        plain = [re.sub(r"</?u>", "", v, flags=re.I).strip() for v in vals]

        # 1. Topic 02 — Word Stress verification
        if tid == "02":
            res_list = [lookup_word_stress(pv) for pv in plain]
            if any(r is None for r in res_list):
                continue
            positions = [r[0] for r in res_list if r is not None]
            ipas = [r[1] for r in res_list if r is not None]
            counts = {p: positions.count(p) for p in set(positions)}
            odd_p = [p for p, c in counts.items() if c == 1]
            if len(odd_p) != 1 or len(counts) != 2:
                continue
            odd_pos = odd_p[0]
            other_pos = [p for p in counts if p != odd_pos][0]
            odd_idx = positions.index(odd_pos)
            correct_lt = ("A", "B", "C", "D")[odd_idx]
            verified_ids.add(getattr(q, "id", "") or getattr(q, "q_hash", ""))
            cur_ans = str(getattr(q, "answer", "") or "").strip().upper()[:1]
            if cur_ans != correct_lt or len(getattr(q, "ipa", None) or []) != 4:
                q.answer = correct_lt
                if all(r[2] == "lexicon" for r in res_list if r is not None):
                    q.ipa = ipas
                elif len(getattr(q, "ipa", None) or []) != 4:
                    q.ipa = ipas
                q.formula = f"Xác định vị trí trọng âm chính từng từ: 3 từ nhấn âm tiết thứ {other_pos}, chỉ 1 từ nhấn âm tiết thứ {odd_pos}."
                q.explanation = f"{correct_lt}. {plain[odd_idx]} nhấn trọng âm ở âm tiết thứ {odd_pos}, khác với 3 từ còn lại nhấn âm tiết thứ {other_pos}."
                stress_fixed += 1
            continue

        # 2. Topic 01 — High-confidence underlined h / ch / th / i verification
        if tid == "01":
            cls_list = [classify_underlined_sound(v) for v in vals]
            if any(c is None for c in cls_list):
                continue
            groups = {c[1] for c in cls_list if c is not None}
            if len(groups) != 1:
                continue
            sounds = [c[0] for c in cls_list if c is not None]
            counts = {s: sounds.count(s) for s in set(sounds)}
            odd_s = [s for s, c in counts.items() if c == 1]
            if len(odd_s) != 1 or len(counts) != 2:
                continue
            odd_sound = odd_s[0]
            other_sound = [s for s in counts if s != odd_sound][0]
            odd_idx = sounds.index(odd_sound)
            correct_lt = ("A", "B", "C", "D")[odd_idx]
            verified_ids.add(getattr(q, "id", "") or getattr(q, "q_hash", ""))
            cur_ans = str(getattr(q, "answer", "") or "").strip().upper()[:1]
            if cur_ans != correct_lt or len(getattr(q, "ipa", None) or []) != 4:
                q.answer = correct_lt
                q.ipa = sounds
                grp = next(iter(groups))
                q.formula = f"Phân biệt cách đọc nhóm chữ '{grp}' theo phiên âm chuẩn: {odd_sound} vs {other_sound}."
                q.explanation = f"{correct_lt}. {plain[odd_idx]} đọc phần gạch chân là {odd_sound}, khác với 3 từ còn lại đọc là {other_sound}."
                vowel_fixed += 1

    return {"stress_fixed": stress_fixed, "vowel_fixed": vowel_fixed, "verified_ids": verified_ids}
