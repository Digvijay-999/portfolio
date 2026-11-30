import Hero from "@/components/Hero";
import Chapter from "@/components/Chapter";

// Phase 2 test page: the hero and two temporary chapters to prove the engine. Phase 4 replaces it.
export default function Home() {
  return (
    <main>
      <Hero />
      <Chapter
        id="t1"
        order={1}
        shapes={["tasklane", "tasklane-timeline"]}
        side="left"
        header={<h2 className="text-5xl font-semibold tracking-tight">Test chapter one</h2>}
        beats={[
          { spec: { focus: [1] }, content: <p className="text-quiet">Beat one lights lane 1.</p> },
          { spec: { focus: [10] }, content: <p className="text-quiet">Beat two lights the killed job.</p> },
          { spec: { kf: 1, focus: [11, 12, 13] }, content: <p className="text-quiet">Beat three morphs to the timeline.</p> },
        ]}
      />
      <Chapter
        id="t2"
        order={2}
        shapes={["documind-pages", "documind-chunks", "documind-answer"]}
        side="right"
        header={<h2 className="text-5xl font-semibold tracking-tight">Test chapter two</h2>}
        beats={[
          { spec: {}, content: <p className="text-quiet">Pages.</p> },
          { spec: { kf: 1 }, content: <p className="text-quiet">Chunks.</p> },
          { spec: { kf: 2, focus: [1, 2, 3] }, content: <p className="text-quiet">Answer with citations.</p> },
        ]}
      />
      <div className="h-svh" />
    </main>
  );
}
