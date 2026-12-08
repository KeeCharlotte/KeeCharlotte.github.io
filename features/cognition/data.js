import { ContentCatalog } from "../../shared/content-registry.js";

/* Cognition category data. */

export const cognitionThemeOrder = [
  "personality-destiny",
  "worldview",
  "emotion-reason",
  "meaning-freedom",
  "self-integration",
  "human-ethics",
];

export const cognitionThemes = {
  "personality-destiny": {
    routeLabel: "個性即命運",
    title: "個性即命運",
    subtitle: "Personality as Destiny",
    type: "theory",
    status: "Developing theory",
    summary: "從個性、偏好、選擇與結果之間的連鎖關係，推導命運為何可被預測，也為何仍能被改變。",
    theory: {
      thesis:
        "個性即命運。命運不是固定不變的結果，而是穩定思考模式長期推動偏好與選擇後，形成的高機率人生軌跡。",
      copy: "這是我自己從「命運是什麼」開始，一個步驟一個步驟推導出的模型。核心不是把命運理解成神祕的預定結果，而是把它拆成可以追蹤的因果鏈。",
      chain: [
        "個性\n（思考模式）",
        "情境中的\n偏好作法",
        "反覆出現的\n選擇與行為",
        "長期累積的\n結果",
        "命運",
      ],
      steps: [
        "人出生時就帶有某些個性傾向。",
        "個性會影響一個人在遇到事情時偏好的處理方式。",
        "當相似的偏好在不同情境中反覆出現，選擇與結果就會形成可辨識的模式。",
        "多個長期模式累積後，一個人的人生走向便能在一定程度上被合理推斷；我把這個高機率軌跡稱為命運。",
        "命運不是不可改變。若能改變個性，偏好與選擇也會改變，人生軌跡便會跟著改變。",
        "真正困難的地方在於：個性不是單一行為，而是更底層的思考模式。行為可以暫時壓住，思考模式卻很難重寫，所以改變命運需要非常大的努力。",
      ],
      changeTitle: "命運可以改變，但成本很高。",
      change:
        "改變表面的行為不等於改變個性；只有當底層思考模式真的改變，偏好與長期選擇才會跟著穩定改變，形成不一樣的命運。",
    },
  },
  worldview: {
    routeLabel: "世界觀角度",
    title: "世界觀角度",
    subtitle: "Worldview & Metaphysics",
    type: "reflection",
    summary: "從世界是否可被規則、數學與物理還原，到把視角拉離自身後重新觀看人類。",
    reflections: [
      {
        title: "世界作為規則實驗場",
        thought:
          "我曾經想過，這個世界的本質可能是一個由精密規則打造的實驗場。只要規定每一個原子的行為，就等於規定了整個底層世界的運作，其他事物理論上都可以透過足夠精密的計算被推導。\n\n我當時把「生物」想成整個系統裡唯一真正的變數：高等生物或許設下這個場域，就是想觀察在固定規則之下，生物是否會產生連設計者自己都沒有預想過的新結論、新技術或新的可能性。",
      },
      {
        title: "數學與物理作為世界底層",
        thought:
          "我常覺得這個世界本質上就是由數學和物理組成的。看到風吹樹葉，腦中會自動去想風作用在葉面的力、面積與做功，為什麼最後會形成眼前的晃動；看到下雨，也會想像水滴落在葉面上的過程。\n\n這種習慣讓我進一步想到：如果變數與規則都足夠完整，世界是不是能被精密的數學計算模擬出來？",
      },
      {
        title: "衛星/宇宙視角",
        thought:
          "遇到壓力或煩心事時，我會刻意把視角從自己身上抽離，想像自己站在地球外太空，用衛星或宇宙視角看整個人類社會、國與國之間的連結與繁榮。\n\n在那個尺度下，我會覺得大家終究都只是地球上的人類與生物，國界、人種與眼前的衝突都突然變得很小。再從這個視角回頭看自己正在承受的壓力，就會覺得事情其實沒有原本感受到的那麼巨大。\n\n同時會感到紛爭有多不合理，不分種族、國家，所有人類、生物都生活在「地球」，以那個視角來看，所有國家、人類其實都是一個連貫的群體。",
      },
    ],
  },
  "emotion-reason": {
    routeLabel: "情緒與理性的運作",
    title: "情緒與理性的運作",
    subtitle: "Emotion & Reason",
    type: "reflection",
    summary: "情緒可以真實發生，理性也能同時分析；重點不是消除情緒，而是理解自己能控制什麼。",
    reflections: [
      {
        title: "情緒與理性雙軌並行",
        thought:
          "遇到會引發情緒的事情時，我會先感受到情緒本身，例如難過、流眼淚，接著腦袋會開始反思：為什麼我有這個情緒？我真正的感受是什麼？這件事真的造成了這麼大的傷害，還是情緒把它放大了？\n\n被罵的時候這件事尤其明顯。就算我知道問題點在哪裡、正在分析自己哪裡做錯、為什麼會這樣做、之後要怎麼改，我還是可能難過甚至掉眼淚。我沒有辦法只靠理性關掉生理上的情緒反應，但理性分析可以同時存在，兩條軌道並不衝突。",
      },
      {
        title: "只處理自己能控制的部分",
        thought:
          "我認為自己不能改變別人，抱怨也不能改變已經發生的事實，所以遇到狀況時，我通常會很快接受現況，然後開始想能怎麼處理。\n\n我真正能控制的是自己的應對、判斷與改進；別人的反應、已發生的事情、別人的情緒則不是我能直接控制的。這也是為什麼我不太容易長時間停留在生氣或抱怨裡。",
      },
      {
        title: "興趣本身就足夠成為動機",
        thought:
          "我常常會一直問自己「我到底要做什麼？為什麼要做？」但想到最後，我發現答案其實沒有那麼複雜：因為我有興趣、因為我想做，這樣就夠了。\n\n我不需要靠它證明自己，也不需要先替結果焦慮，不需要把喜歡做的事變成一個一定要交付成果的責任。我就只是在做自己喜歡做的事。",
      },
    ],
  },
  "meaning-freedom": {
    routeLabel: "存在意義與自由",
    title: "存在意義與自由",
    subtitle: "Meaning & Freedom",
    type: "reflection",
    summary: "把社會規則拆回最底層，重新問：誰規定人一定要厲害、進步，或活成某一種標準答案？",
    reflections: [
      {
        title: "經驗不構成支配他人的資格",
        thought:
          "我從以前就會想：為什麼大人常覺得自己一定比小孩厲害？後來我覺得，很多時候只是因為大人經歷過比較多事情，知道某些狀況發生時該怎麼辦。但小孩也可以自己去踩那些坑、自己經歷，經驗上的差距不代表小孩本質上比較差。\n\n這又延伸成另一個問題：為什麼不夠厲害、不夠專業、不夠有知識、甚至不夠努力，就理所當然應該被罵？這些標準是人類社會建立的規則，不是宇宙本身的真理。\n\n如果把現代社會拆回最原始的生存狀態，人類至少要做到的是生存與繁衍；在那之外，我不認為每個人都必須向別人證明自己的價值。只要能靠自己活下去、知道自己喜歡什麼，並且活得開心，對我來說就已經成立。",
      },
      {
        title: "生命沒有預設意義",
        thought:
          "我也思考過意識的本質與生命的意義，最後得到的結論是：生命沒有一個預先替所有人設定好的意義。\n\n每個人來到這個世界上，都有自己想達成的目標、想過的生活方式。既然沒有統一答案，那意義就是做自己真正想做的事，讓整個人生過上自己想要的生活，就是這麼簡單。",
      },
    ],
  },
  "self-integration": {
    routeLabel: "自我整合與幸福",
    title: "自我整合與幸福",
    subtitle: "Self-Integration & Contentment",
    type: "reflection",
    summary: "低物慾、對當下生活的滿足，以及同時容納平淡、探索與持續思考的生活方式。",
    reflections: [
      {
        title: "如果重來一次，我仍會選現在的人生",
        thought:
          "我很少產生羨慕的感覺。看到很有錢、生活非常奢侈的人，我不太會產生羨慕或比較的感覺，心情、想法幾乎不會有任何波動。因為我覺得自己現在已經很幸福了，我也有他們無法體會到的幸福。\n\n我的人生目標很單純：活得開心、做自己想做的事。\n\n我很享受現在的生活，回頭看以前的事情也常覺得很好笑、很懷念。若能讓完全一樣的人生從頭再來一次，我會非常願意。我對其他人的生活也會有興趣，但最後還是覺得自己的生活最舒服。",
      },
      {
        title: "平淡與遠方可以同時成立",
        thought:
          "我常覺得自己的喜好看起來很矛盾：我很喜歡跟自己愛的人悠閒、平淡地過生活，但同時也會想自己一個人去環遊世界、跑進深山，看不同的風景。\n\n後來我比較不把這理解成真正的矛盾。穩定的關係與日常可以是心理上的錨點，而獨自探索未知則是另一種驅力；我可以同時需要連結，也同時需要自由與探索。",
      },
      {
        title: "日常中的逆向工程與心智模擬",
        thought:
          "我從以前就很習慣在洗澡、做家事、走路的時候讓腦袋自己開始運轉。看到旁邊的電線桿，就會開始想它是怎麼做的、上面的線各自是做什麼；遇到事情，又可能跳去想人生的意義、為什麼一定要進步或變強。\n\n想到遊戲或系統時，我也會開始模擬它應該怎麼設計、可能遇到哪些問題，聯想到玩過的遊戲或看過的動畫裡有什麼可以參考，然後在腦海裡一步一步把整個流程走完。",
      },
      {
        title: "小幸福本身就是生活",
        thought:
          "我的日常其實很單純：喜歡打遊戲、看動漫，也喜歡生活裡很小的幸福——吃吃喝喝、悠閒地散步、看看沿途的風景。\n\n我不需要每一段時間都在追求更大的成就；這些很普通的體驗本身，就是我真正喜歡的生活。只要知道自己想要什麼樣的生活，就會知道自己需要多少能力、要付出多大的努力，就不會無謂的追求而不停下來享受。",
      },
    ],
  },
  "human-ethics": {
    routeLabel: "人性、倫理與人際邊界",
    title: "人性、倫理與人際邊界",
    subtitle: "Human Nature, Ethics & Boundaries",
    type: "reflection",
    summary: "承認人的存在平等，同時保留清楚的喜惡、真誠問題、求助方式與人際距離。",
    reflections: [
      {
        title: "人的本質平等與行為界線",
        thought:
          "我認為所有人類在本質上都是平等的。馬斯克、愛因斯坦、牛頓或任何普通人，一樣要吃飯、喝水，都有喜歡的事情，被罵也會不開心、會有情緒。\n\n以前我很難理解黑道、動不動就罵人或容易生氣的人，後來我會試著把他們也看成和我一樣呼吸、吃飯、活著的人。我不知道他們經歷了什麼、不知道他們的想法是什麼，我能做的就只有「慶幸我自己的環境、思想造就了我現在這個人，並好好珍惜」。理解這件事，不代表我必須喜歡所有人的行為。對很頑固不聽勸、會陷害人、虐待人、完全不顧別人死活的行為，我仍然會有非常明確的厭惡。\n\n所以對我來說，「所有人作為人是平等的」和「我可以討厭某些行為或某些人」完全可以同時成立。",
      },
      {
        title: "表現出的善意與內心真實",
        thought:
          "我思考過，一個人表現出來的行為和他心裡真正的想法，到底哪一個更重要。\n\n假設一個人一輩子都對我非常好，直到去世，即使他內心其實極度討厭我，我的一生仍然可能因為他的行為而感到幸福。相反，如果一個人心裡極度喜歡我，卻因為某些原因一直無法表達，表現甚至讓我誤以為他討厭我，那我可能到他去世都不會知道真相。\n\n如果一個人不在乎別人心裡怎麼想，第一種或許更好；如果一個人真正想理解、同理對方，第二種內在真實又可能更重要。但最後我發現，整個問題有一個更底層的限制：人可能說謊，我們本質上不可能完全確認另一個人的內心。因此，要做的事就只有不斷溝通，不要隨意揣測他人的想法，然後盡可能讓雙方都過上舒服的生活。",
      },
    ],
  },
};

export const cognitionPageData = {
  eyebrow: "Ability · Cognition",
  title: "Cognition",
  introEn:
    "A record of how I reason about the world, emotion, meaning, human nature, and the patterns behind choice.",
  introZh: "這裡紀錄對世界、情緒、意義、人性與選擇模式的思考。",
  archiveTitle: "Reflection archive",
};

function validateCognitionMeta(meta) {
  for (const key of ["eyebrow", "title", "introEn", "introZh", "archiveTitle"]) {
    if (typeof meta[key] !== "string" || !meta[key].trim())
      throw new TypeError("Cognition metadata." + key + " is required");
  }
}

function validateCognitionEntry(entry, slug) {
  if (!entry.title || !entry.subtitle || !entry.summary)
    throw new TypeError("Cognition " + slug + " requires title, subtitle and summary");
  if (entry.type === "theory") {
    const theory = entry.theory;
    if (
      !theory ||
      !theory.thesis ||
      !theory.copy ||
      !theory.changeTitle ||
      !theory.change ||
      !Array.isArray(theory.chain) ||
      !theory.chain.length ||
      theory.chain.some((item) => typeof item !== "string" || !item.trim()) ||
      !Array.isArray(theory.steps) ||
      !theory.steps.length ||
      theory.steps.some((item) => typeof item !== "string" || !item.trim())
    ) {
      throw new TypeError("Cognition theory " + slug + " is incomplete");
    }
  } else if (entry.type === "reflection") {
    if (
      !Array.isArray(entry.reflections) ||
      !entry.reflections.length ||
      entry.reflections.some((item) => !item.title || !item.thought)
    ) {
      throw new TypeError("Cognition reflection " + slug + " is incomplete");
    }
  } else {
    throw new TypeError("Cognition " + slug + " has an unsupported content type");
  }
}

ContentCatalog.register("cognition", {
  meta: cognitionPageData,
  entries: cognitionThemes,
  order: cognitionThemeOrder,
  validateEntry: validateCognitionEntry,
  validateMeta: validateCognitionMeta,
});
