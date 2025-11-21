/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { CommandResult, EnhancePayload } from "@/types";
import { generateVideoFromImage } from "@/utils/videoComposer";

const INITIAL_RESULT: CommandResult = {
  enhancedPrompt: "",
  imageUrl: "",
  imagePrompt: "",
  videoPrompt: "",
  actionItems: [],
  tone: "",
};

export default function CommandStudio() {
  const [command, setCommand] = useState("");
  const [result, setResult] = useState<CommandResult>(INITIAL_RESULT);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hasResult = useMemo(
    () => Boolean(result?.enhancedPrompt && result?.imageUrl),
    [result]
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!command.trim()) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setVideoUrl(null);

    try {
      const payload: EnhancePayload = { command };
      const response = await fetch("/api/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Unable to enhance that idea right now. Try again.");
      }

      const data = (await response.json()) as CommandResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error occurred");
      setResult(INITIAL_RESULT);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVideoBuild = useCallback(async () => {
    if (!result?.imageUrl) {
      return;
    }
    setIsGeneratingVideo(true);
    setError(null);

    try {
      const url = await generateVideoFromImage({
        imageUrl: result.imageUrl,
        canvas: canvasRef.current,
      });
      setVideoUrl(url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Video composer hit an unexpected snag."
      );
    } finally {
      setIsGeneratingVideo(false);
    }
  }, [result?.imageUrl]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-6 py-12 text-slate-50 lg:px-16">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_55%)]" />
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <header className="flex flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-4 py-1 text-xs uppercase tracking-[0.3em] text-cyan-300">
            Idea-to-assets studio
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
            Transform raw commands into launch-ready visuals.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Paste any concept, campaign line, or creative command. We&apos;ll
            elevate it into a production-ready prompt, synthesize an image, and
            build a motion-ready video clip you can download instantly.
          </p>
        </header>

        <section className="grid gap-8 md:grid-cols-[minmax(0,_1.1fr)_minmax(0,_1fr)]">
          <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-slate-900/60 p-8 shadow-[0_30px_80px_-40px_rgba(59,130,246,0.45)] backdrop-blur-xl">
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <label
                htmlFor="command"
                className="text-sm font-semibold uppercase tracking-[0.32em] text-slate-400"
              >
                Raw command
              </label>
              <textarea
                id="command"
                name="command"
                className="h-40 w-full rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-base leading-6 text-slate-100 outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-500/40"
                placeholder="Example: Launch teaser for eco-friendly sneaker drop with neon city vibes."
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                autoComplete="off"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold uppercase tracking-widest text-slate-950 transition hover:bg-cyan-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                disabled={isLoading}
              >
                {isLoading ? "Generating..." : "Elevate my idea"}
              </button>
            </form>
            {error ? (
              <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            ) : null}
            {hasResult ? (
              <div className="flex flex-col gap-6">
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-slate-100">
                    Enhanced master prompt
                  </h2>
                  <p className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-200">
                    {result.enhancedPrompt}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">
                      Image angle
                    </h3>
                    <p className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-200">
                      {result.imagePrompt}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">
                      Motion direction
                    </h3>
                    <p className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-200">
                      {result.videoPrompt}
                    </p>
                  </div>
                </div>
                {result.actionItems.length ? (
                  <div className="flex flex-col gap-3">
                    <h3 className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">
                      Creative nudges
                    </h3>
                    <ul className="grid gap-3">
                      {result.actionItems.map((item) => (
                        <li
                          className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-200"
                          key={item}
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-slate-900/30 p-8 backdrop-blur-3xl">
            <div className="aspect-[9/16] w-full overflow-hidden rounded-3xl border border-white/5 bg-slate-950/70 shadow-[0_40px_120px_-50px_rgba(6,182,212,0.35)]">
              {hasResult ? (
                <img
                  src={`${result.imageUrl}&cacheBust=${Date.now()}`}
                  alt="Generative result"
                  className="h-full w-full object-cover"
                  draggable={false}
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">
                  Image preview arrives after you elevate an idea.
                </div>
              )}
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={result.imageUrl || "#"}
                  download="command-studio-image.png"
                  className="inline-flex items-center justify-center rounded-xl border border-cyan-400/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.32em] text-cyan-300 transition hover:border-cyan-300 hover:text-cyan-200 disabled:cursor-not-allowed disabled:border-white/10 disabled:text-slate-500"
                  aria-disabled={!hasResult}
                >
                  Download image
                </a>
                <button
                  type="button"
                  onClick={handleVideoBuild}
                  disabled={!hasResult || isGeneratingVideo}
                  className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.32em] text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-cyan-500/40"
                >
                  {isGeneratingVideo ? "Rendering..." : "Build motion clip"}
                </button>
                {videoUrl ? (
                  <a
                    href={videoUrl}
                    download="command-studio-video.webm"
                    className="inline-flex items-center justify-center rounded-xl border border-emerald-400/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.32em] text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200"
                  >
                    Download video
                  </a>
                ) : null}
              </div>
              <p className="text-xs uppercase tracking-[0.42em] text-slate-500">
                Tone signature:{" "}
                <span className="text-cyan-300">{result.tone || "—"}</span>
              </p>
            </div>
            <canvas
              ref={canvasRef}
              className="hidden"
              width={1080}
              height={1920}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
