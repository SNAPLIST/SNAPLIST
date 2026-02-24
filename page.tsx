"use client";

import { useState } from "react";
import CameraView from "./components/CameraView";
import LabelScanner from "./components/LabelScanner";
import ListingPreview, { ListingResult } from "./components/ListingPreview";

type AppStep = "CAMERA" | "LABEL_SCAN" | "PROCESSING" | "PREVIEW" | "PUBLISHED";

export default function Home() {
  const [currentStep, setCurrentStep] = useState<AppStep>("CAMERA");

  // State for holding captured images & AI results
  const [mainImage, setMainImage] = useState<File | null>(null);
  const [labelImage, setLabelImage] = useState<File | null>(null);
  const [result, setResult] = useState<ListingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMainCapture = (file: File) => {
    setMainImage(file);
    setCurrentStep("LABEL_SCAN");
  };

  const handleLabelCapture = (file: File) => {
    setLabelImage(file);
    startProcessing(mainImage!, file);
  };

  const handleSkipLabel = () => {
    startProcessing(mainImage!, null);
  };

  const startProcessing = async (main: File, label: File | null) => {
    setCurrentStep("PROCESSING");
    setError(null);
    setResult(null);

    try {
      const fd = new FormData();
      fd.append("photo", main);
      if (label) {
        fd.append("labelPhoto", label);
      }

      const res = await fetch("/api/generate", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || "Erreur de génération.");
        return;
      }

      setResult(data);
      setCurrentStep("PREVIEW");
    } catch (err: any) {
      setError(err?.message || "Erreur réseau inconnue.");
    }
  };

  const resetFlow = () => {
    setMainImage(null);
    setLabelImage(null);
    setResult(null);
    setError(null);
    setCurrentStep("CAMERA");
  };

  return (
    <main className="min-h-[100dvh] bg-black text-white font-sans overflow-hidden selection:bg-indigo-500/30">

      {currentStep === "CAMERA" && (
        <CameraView onCapture={handleMainCapture} />
      )}

      {currentStep === "LABEL_SCAN" && (
        <LabelScanner
          onCapture={handleLabelCapture}
          onSkip={handleSkipLabel}
        />
      )}

      {currentStep === "PROCESSING" && (
        <div className="flex flex-col items-center justify-center h-[100dvh] bg-gradient-to-b from-slate-900 to-black w-full px-6 text-center">

          {!error ? (
            <>
              {/* Animated Magic Circle */}
              <div className="relative w-32 h-32 mb-8">
                <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 border-r-purple-500 animate-[spin_2s_linear_infinite]" />
                <div className="absolute inset-2 rounded-full border-4 border-transparent border-b-pink-500 border-l-violet-500 animate-[spin_1.5s_linear_infinite_reverse]" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-10 h-10 text-white animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
              </div>

              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 animate-pulse mb-3">
                L'IA rédige votre annonce...
              </h2>
              <p className="text-slate-400 text-sm max-w-[280px]">
                Analyse des vêtements, estimation du prix, et génération SEO en cours.
              </p>
            </>
          ) : (
            <div className="bg-red-500/10 border border-red-500/30 rounded-3xl p-6 max-w-sm">
              <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              <h3 className="text-lg font-bold text-white mb-2">Oops, petit souci</h3>
              <p className="text-sm text-red-200 mb-6">{error}</p>
              <button onClick={resetFlow} className="w-full py-3 bg-red-500 hover:bg-red-400 text-white font-bold rounded-xl transition-colors">
                Réessayer
              </button>
            </div>
          )}

        </div>
      )}

      {currentStep === "PREVIEW" && result && mainImage && (
        <ListingPreview
          result={result}
          mainImage={mainImage}
          onPublish={() => setCurrentStep("PUBLISHED")}
          onReset={resetFlow}
        />
      )}

      {currentStep === "PUBLISHED" && (
        <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-green-500 text-black px-6 text-center">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 shadow-2xl animate-bounce">
            <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
          </div>
          <h2 className="text-4xl font-black mb-4 tracking-tighter">En ligne !</h2>
          <p className="font-medium text-green-900 mb-8 max-w-[260px] text-lg">
            Votre article est prêt à être vendu en un temps record.
          </p>
          <button
            onClick={resetFlow}
            className="px-8 py-4 rounded-2xl font-bold bg-black text-white text-lg w-full max-w-xs shadow-xl active:scale-95 transition-transform"
          >
            Vendre un autre article
          </button>
        </div>
      )}

    </main>
  );
}