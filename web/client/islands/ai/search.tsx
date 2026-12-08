/**
 * 図解AI chapter 6: what is new reaches the model through the harness's tools.
 *
 * The model only knows what it was trained on, and it is never written. Asked about this weekend's
 * weather, it writes a request to search instead of an answer; the harness runs the search on the
 * internet, adds what it found to the script, and shows the model the script again. The found text
 * lives in that one script — the model's fingerprint stays where it was.
 */

import { clientEntry, css, type Handle } from "@remix-run/component";

import {
  Chip,
  Fingerprint,
  Flow,
  MODEL_FINGERPRINT,
  Party,
} from "../../ui/ai_art.tsx";
import { captionStyle, emphasize, StepBar } from "../../ui/controls.tsx";
import { Icon } from "../../ui/icons.tsx";
import { color } from "../../tokens.ts";

type Focus = "user" | "harness" | "engine" | "model" | "web";

interface Step {
  caption: string;
  focus: Focus[];
  /** Which arrow is moving: to the harness, between harness and engine, out to the web, or back. */
  flow: "in" | "engine" | "web" | "back" | null;
  /** The person has asked. */
  asked: boolean;
  /** The model has written its request to search. */
  called: boolean;
  /** The harness has searched, and has what it found. */
  found: boolean;
  /** What was found is in the script. */
  inScript: boolean;
  answered: boolean;
}

const QUESTION = "今週末の横浜の天気は？";
const QUERY = "横浜 天気 週末";
const FOUND = "天気予報サイト：土曜は晴れ、日曜は雨";
const ANSWER = "土曜は晴れ、日曜は雨の予報です（出典：天気予報サイト）";

const steps: Step[] = [
  {
    caption:
      "モデルが知っているのは、<作られた時点までのこと>だけ。モデルは読むだけで書きかわらないから、その後に起きたことは、モデルの中にはない。",
    focus: ["model"],
    flow: null,
    asked: false,
    called: false,
    found: false,
    inScript: false,
    answered: false,
  },
  {
    caption:
      `あなたが「${QUESTION}」と聞く。ハーネスは台本に、質問といっしょに<使える道具>を書いておく。今回は「ウェブ検索」。`,
    focus: ["user", "harness"],
    flow: "in",
    asked: true,
    called: false,
    found: false,
    inScript: false,
    answered: false,
  },
  {
    caption:
      `モデルは週末の天気を知らない。そこで答えのかわりに、<「検索して：${QUERY}」>と書く。モデルにできるのは、文字を書くことだけ。`,
    focus: ["engine", "model"],
    flow: "engine",
    asked: true,
    called: true,
    found: false,
    inScript: false,
    answered: false,
  },
  {
    caption:
      "その文字を読んだ<ハーネス>が、本当にインターネットで検索する。見つかったページを開いて、天気の部分を読みとる。",
    focus: ["harness", "web"],
    flow: "web",
    asked: true,
    called: true,
    found: true,
    inScript: false,
    answered: false,
  },
  {
    caption:
      "ハーネスは、見つけたことを<台本に足して>、もう一度モデルに見せる。モデルはそれを読んで、答えの文章を作る。",
    focus: ["harness", "engine", "model"],
    flow: "engine",
    asked: true,
    called: true,
    found: true,
    inScript: true,
    answered: false,
  },
  {
    caption:
      `答えがあなたに届く。調べたことは<今回の台本>に入っただけ。モデルの指紋は<${MODEL_FINGERPRINT}>のままで、つぎにだれかが聞いたら、また検索からやり直す。`,
    focus: ["user", "model"],
    flow: "back",
    asked: true,
    called: true,
    found: true,
    inScript: true,
    answered: true,
  },
];

export const Search = clientEntry(
  import.meta.url,
  function Search(handle: Handle) {
    let step = 0;
    const go = (next: number) => {
      step = Math.max(0, Math.min(steps.length - 1, next));
      handle.update();
    };

    return () => {
      const s = steps[step];
      const hot = (f: Focus) => s.focus.includes(f);
      const dim = (f: Focus) => !hot(f);

      return (
        <div>
          <div mix={rowStyle}>
            <Party role="user" active={hot("user")} dim={dim("user")}>
              {s.asked ? <Chip>{QUESTION}</Chip> : null}
              {s.answered ? <Chip tone="answer" fresh>{ANSWER}</Chip> : null}
            </Party>
            <Flow
              active={s.flow === "in" || s.flow === "back"}
              back={s.flow === "back"}
            />
            <div mix={harnessColumnStyle}>
              <Party
                role="harness"
                name="あなたのハーネス"
                note="道具：ウェブ検索"
                active={hot("harness")}
                dim={dim("harness")}
              >
                {s.called
                  ? <Chip tone="rule" fresh>検索して：{QUERY}</Chip>
                  : null}
              </Party>
              <div
                mix={[
                  webFlowStyle,
                  s.flow === "web" ? webFlowActiveStyle : null,
                ]}
                aria-hidden="true"
              >
                <Icon name="arrowDown" size="1.2rem" />
                <Icon name="arrowUp" size="1.2rem" />
              </div>
              <Party
                role="web"
                note="検索サービスと、ふつうのウェブページ"
                active={hot("web")}
                dim={dim("web")}
              >
                {s.found ? <Chip tone="found" fresh>{FOUND}</Chip> : null}
              </Party>
            </div>
            <Flow
              active={s.flow === "engine"}
              label="台本"
            />
            <Party role="engine" active={hot("engine")} dim={dim("engine")}>
              <Party
                role="model"
                note="知っているのは、作られた時点まで"
                active={hot("model")}
                dim={dim("model")}
              >
                <Fingerprint value={MODEL_FINGERPRINT} />
              </Party>
              {s.asked
                ? (
                  <span mix={scriptStyle}>
                    <Chip tone="rule">使える道具：ウェブ検索</Chip>
                    <Chip>{QUESTION}</Chip>
                    {s.inScript
                      ? <Chip tone="found" fresh>調べた結果：{FOUND}</Chip>
                      : null}
                  </span>
                )
                : null}
            </Party>
          </div>
          <p mix={captionStyle} key={step}>{emphasize(s.caption)}</p>
          <StepBar step={step} total={steps.length} onGo={go} />
        </div>
      );
    };
  },
);

const rowStyle = css({
  display: "grid",
  gridTemplateColumns:
    "minmax(0, 1fr) auto minmax(0, 1.3fr) auto minmax(0, 1.4fr)",
  alignItems: "start",
  gap: "0.5rem",
  "@media (max-width: 640px)": { gridTemplateColumns: "minmax(0, 1fr)" },
});

/** The harness, with the internet it reaches hanging below it. */
const harnessColumnStyle = css({ display: "grid", gap: "0.3rem" });

const webFlowStyle = css({
  display: "flex",
  justifyContent: "center",
  gap: "0.2rem",
  color: color.line,
});

const webFlowActiveStyle = css({
  color: color.accent,
  "& svg": { animation: "float 900ms ease-in-out infinite" },
});

const scriptStyle = css({ display: "flex", flexWrap: "wrap", gap: "0.3rem" });
