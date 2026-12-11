import Foundation
import Capacitor
import AVFoundation
import Speech

/// Tako : transcription mot à mot d'un fichier vidéo, sur l'iPhone, sans internet (SpeechAnalyzer, iOS 26).
/// L'app web copie la vidéo dans le cache, puis appelle `transcribe` : la bande son est extraite, transcrite phrase par phrase
/// avec la seconde de chaque phrase, et renvoyée. Les noms de techniques sont donnés au modèle comme vocabulaire.
@objc(TranscribePlugin)
public class TranscribePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TranscribePlugin"
    public let jsName = "Transcribe"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "transcribe", returnType: CAPPluginReturnPromise)
    ]

    @objc func available(_ call: CAPPluginCall) {
        let lang = call.getString("lang") ?? "en-US"
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            Task {
                guard SpeechTranscriber.isAvailable else { call.resolve(["ok": false, "why": "appareil"]); return }
                guard let loc = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: lang)) else {
                    call.resolve(["ok": false, "why": "langue"]); return
                }
                call.resolve(["ok": true, "locale": loc.identifier(.bcp47)])
            }
            return
        }
        #endif
        call.resolve(["ok": false, "why": "ios"])
    }

    @objc func transcribe(_ call: CAPPluginCall) {
        guard let uri = call.getString("uri"), let url = URL(string: uri) else { call.reject("Fichier introuvable."); return }
        let lang = call.getString("lang") ?? "en-US"
        let words = call.getArray("words", String.self) ?? []
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            Task {
                do {
                    let lines = try await self.run(url: url, lang: lang, words: words)
                    call.resolve(["lines": lines])
                } catch {
                    call.reject("Transcription sur l'iPhone impossible : \(error.localizedDescription)")
                }
            }
            return
        }
        #endif
        call.reject("Il faut iOS 26 pour la transcription sur l'iPhone.")
    }

    #if compiler(>=6.2)
    @available(iOS 26.0, *)
    private func run(url: URL, lang: String, words: [String]) async throws -> [[String: Any]] {
        if SFSpeechRecognizer.authorizationStatus() == .notDetermined {
            _ = await withCheckedContinuation { (c: CheckedContinuation<SFSpeechRecognizerAuthorizationStatus, Never>) in
                SFSpeechRecognizer.requestAuthorization { status in c.resume(returning: status) }
            }
        }
        progress("audio", 0, 0)
        let audioURL = try await exportAudio(url)
        defer { try? FileManager.default.removeItem(at: audioURL) }
        guard let loc = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: lang)) else {
            throw NSError(domain: "Tako", code: 1, userInfo: [NSLocalizedDescriptionKey: "langue non prise en charge par l'iPhone"])
        }
        let transcriber = SpeechTranscriber(locale: loc, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
        if let request = try await AssetInventory.assetInstallationRequest(supporting: [transcriber]) {
            progress("modele", 0, 0)
            try await request.downloadAndInstall()
        }
        let analyzer = SpeechAnalyzer(modules: [transcriber])
        if !words.isEmpty {
            let context = AnalysisContext()
            context.contextualStrings[.general] = Array(words.prefix(300))
            try? await analyzer.setContext(context)
        }
        let file = try AVAudioFile(forReading: audioURL)
        let total = Double(file.length) / max(1, file.fileFormat.sampleRate)
        let collect = Task { () -> [[String: Any]] in
            var out: [[String: Any]] = []
            for try await result in transcriber.results {
                out.append(contentsOf: Self.sentences(result))
                self.progress("ecoute", result.range.end.seconds, total)
            }
            return out
        }
        if let last = try await analyzer.analyzeSequence(from: file) {
            try await analyzer.finalizeAndFinish(through: last)
        } else {
            await analyzer.cancelAndFinishNow()
        }
        return try await collect.value
    }

    /// Une phrase par ligne, avec la seconde où elle commence (d'après le temps de chaque mot)
    @available(iOS 26.0, *)
    private static func sentences(_ result: SpeechTranscriber.Result) -> [[String: Any]] {
        var out: [[String: Any]] = []
        var text = "", start: Double? = nil
        let fallback = result.range.start.seconds
        func flush() {
            let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
            if !t.isEmpty { out.append(["s": max(0, start ?? fallback), "dit": t]) }
            text = ""; start = nil
        }
        for run in result.text.runs {
            let piece = String(result.text[run.range].characters)
            if start == nil, let r = run.audioTimeRange, !piece.trimmingCharacters(in: .whitespaces).isEmpty { start = r.start.seconds }
            text += piece
            let end = piece.trimmingCharacters(in: .whitespaces)
            if let c = end.last, ".?!。？！".contains(c) { flush() }
        }
        flush()
        return out
    }

    @available(iOS 26.0, *)
    private func exportAudio(_ url: URL) async throws -> URL {
        let asset = AVURLAsset(url: url)
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("tako-audio-\(UUID().uuidString).m4a")
        guard let session = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else {
            throw NSError(domain: "Tako", code: 2, userInfo: [NSLocalizedDescriptionKey: "la bande son de la vidéo n'a pas pu être lue"])
        }
        try await session.export(to: out, as: .m4a)
        return out
    }
    #endif

    private func progress(_ step: String, _ s: Double, _ total: Double) {
        notifyListeners("progress", data: ["etape": step, "s": s.isFinite ? s : 0, "total": total.isFinite ? total : 0])
    }
}
