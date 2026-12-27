import SwiftUI
import TroisPointsCore

/// The app’s own site: the one place its address is written.
enum Website {
    static let base = URL(string: "https://100verifs.pages.dev")!
    static func page(_ path: String) -> URL { base.appendingPathComponent(path) }
}

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var confirming = false
    @State private var refused = false
    @State private var path: [String] = []
    @State private var sheet: ExamSheet?

    private var preferences: Preferences { model.progress.preferences }
    private var french: Locale { Locale(identifier: "fr_FR") }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        section("Examen")
                        Toggle("J’ai une date d’examen", isOn: hasDate).rowStyle()
                        if model.examPassed, let exam = preferences.exam {
                            // A date gone by is shown, not edited: the picker would move it to today.
                            row("Date", value: exam.date(calendar: model.clock.calendar).formatted(.dateTime.day().month().year().locale(french)))
                                .rowStyle()
                            Button { sheet = .result } label: {
                                row("Mon résultat", value: model.progress.examAnswer?.score.map { "\($0) sur 3" } ?? "À noter")
                            }
                            .buttonStyle(.plain)
                            .rowStyle()
                            .accessibilityIdentifier("my-result")
                            Button { sheet = .newDate } label: { row("Nouvelle date d’examen", value: "") }
                                .buttonStyle(.plain)
                                .rowStyle()
                                .accessibilityIdentifier("new-date")
                        } else {
                            if preferences.exam != nil {
                                DatePicker("Date", selection: examDate, in: model.clock.now()..., displayedComponents: .date)
                                    .environment(\.locale, french)
                                    .rowStyle()
                            }
                            note("Tes révisions s’arrêtent la veille de l’examen.")
                        }

                        section("Rappel")
                        Toggle("Un rappel chaque jour", isOn: reminder).rowStyle().accessibilityIdentifier("reminder")
                        if preferences.reminder {
                            DatePicker("Heure", selection: reminderTime, displayedComponents: .hourAndMinute)
                                .environment(\.locale, french)
                                .rowStyle()
                        }
                        if refused { note("Les notifications sont coupées. Active-les dans les Réglages de l’iPhone.") }

                        section("Toucher")
                        Toggle("Vibrations", isOn: haptics).rowStyle()

                        section("À propos")
                        NavigationLink(value: "sources") {
                            HStack {
                                Text("Sources")
                                Spacer()
                                Image(systemName: "chevron.right").foregroundStyle(Color.softText)
                            }
                            .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .rowStyle()
                        .accessibilityIdentifier("sources")
                        webLink("Confidentialité", path: "confidentialite")
                        webLink("Aide", path: "aide")
                        HStack {
                            Text("Version")
                            Spacer()
                            Text(version).foregroundStyle(Color.softText).monospacedDigit()
                        }
                        .rowStyle()

                        Button { confirming = true } label: {
                            Text("Remettre à zéro").foregroundStyle(Color.lampRed).frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .rowStyle()
                        .padding(.top, 24)
                        .accessibilityIdentifier("reset")

                        Signature()
                            .padding(.top, 40)
                            .frame(maxWidth: .infinity)
                            .id("signature")
                    }
                    .padding(.horizontal, 20)
                    .padding(.bottom, 32)
                }
                .onAppear { if model.debugScreen == "settings-end" { scroll.scrollTo("signature", anchor: .bottom) } }
            }
            .foregroundStyle(Color.panelText)
            .tint(.signBlue)
            .nightBackground()
            .navigationTitle("Réglages")
            .navigationBarTitleDisplayMode(.inline)
            .solidBar()
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("OK") { dismiss() }.tint(.panelText).accessibilityIdentifier("close")
                }
            }
            .navigationDestination(for: String.self) { _ in SourcesView() }
            .sheet(item: $sheet) { ExamSheetView(sheet: $0) }
            .confirmationDialog("Tout remettre à zéro ?", isPresented: $confirming, titleVisibility: .visible) {
                Button("Effacer ma progression", role: .destructive) {
                    model.reset()
                    dismiss()
                }
                Button("Annuler", role: .cancel) {}
            } message: {
                Text("Les questions solides, la date d’examen et le rappel seront effacés.")
            }
        }
        .onAppear { if model.debugScreen == "sources" { path = ["sources"] } }
    }

    private var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "" }

    /// Opens in the browser. The app itself sends nothing.
    private func webLink(_ title: String, path: String) -> some View {
        Link(destination: Website.page(path)) {
            HStack {
                Text(title)
                Spacer()
                Image(systemName: "arrow.up.right").foregroundStyle(Color.softText)
            }
            .contentShape(.rect)
        }
        .foregroundStyle(Color.panelText)
        .rowStyle()
        .accessibilityHint("S’ouvre dans le navigateur")
        .accessibilityIdentifier(path)
    }

    private func row(_ title: String, value: String) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack {
                Text(title).fixedSize()
                Spacer()
                Text(value).foregroundStyle(Color.softText).fixedSize()
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                Text(value).foregroundStyle(Color.softText)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .contentShape(.rect)
    }

    private func section(_ title: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.subheadline.weight(.semibold)).foregroundStyle(Color.softText).accessibilityAddTraits(.isHeader)
            Hairline()
        }
        .padding(.top, 28)
    }

    private func note(_ text: String) -> some View {
        Text(text).font(.footnote).foregroundStyle(Color.softText).padding(.top, 8)
    }

    private var hasDate: Binding<Bool> {
        Binding(get: { preferences.exam != nil },
                set: { on in model.edit { $0.preferences.exam = on ? model.today + 30 : nil } })
    }
    private var examDate: Binding<Date> {
        Binding(get: { (preferences.exam ?? model.today).date(calendar: model.clock.calendar) },
                set: { date in model.edit { $0.preferences.exam = Day(date, calendar: model.clock.calendar) } })
    }
    private var reminder: Binding<Bool> {
        Binding(get: { preferences.reminder }, set: { on in
            refused = false
            Task {
                await model.setReminder(on)
                refused = on && !model.progress.preferences.reminder
            }
        })
    }
    private var reminderTime: Binding<Date> {
        let calendar = Calendar.current
        return Binding(
            get: { calendar.date(bySettingHour: preferences.reminderMinute / 60, minute: preferences.reminderMinute % 60, second: 0, of: Date()) ?? Date() },
            set: { date in
                let parts = calendar.dateComponents([.hour, .minute], from: date)
                model.edit { $0.preferences.reminderMinute = (parts.hour ?? 18) * 60 + (parts.minute ?? 30) }
                Task { await model.setReminder(true) }
            })
    }
    private var haptics: Binding<Bool> {
        Binding(get: { preferences.haptics }, set: { on in model.edit { $0.preferences.haptics = on } })
    }
}

private extension View {
    func rowStyle() -> some View {
        VStack(spacing: 0) {
            self.frame(minHeight: 52)
            Hairline()
        }
    }
}

struct SourcesView: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text("Les questions et les réponses officielles viennent de la Délégation à la sécurité routière : c’est sa banque des vérifications du permis B, édition de janvier 2018.")
                Text("Les explications, les questions posées autrement, les points à cocher et les dessins sont faits pour cette application.")
                Text("100\u{00A0}Vérifs n’est pas un service de l’État. Une règle a pu changer depuis cette édition. Un doute ? Demande à ton moniteur.")
                Hairline()
                Text("Tout reste sur ton iPhone. Rien ne part sans un mail envoyé par toi. Pas de pub, pas de pistage. Ça marche sans réseau.")
                    .foregroundStyle(Color.softText)
            }
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .foregroundStyle(Color.panelText)
        .nightBackground()
        .navigationTitle("Sources")
        .navigationBarTitleDisplayMode(.inline)
        .solidBar()
    }
}
