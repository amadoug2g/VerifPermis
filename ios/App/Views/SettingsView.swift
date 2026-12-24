import SwiftUI
import TroisPointsCore

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var confirming = false
    @State private var refused = false
    @State private var path: [String] = []

    private var preferences: Preferences { model.progress.preferences }
    private var french: Locale { Locale(identifier: "fr_FR") }

    var body: some View {
        NavigationStack(path: $path) {
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        section("Examen")
                        Toggle("J’ai une date d’examen", isOn: hasDate).rowStyle()
                        if preferences.exam != nil {
                            DatePicker("Date", selection: examDate, in: model.clock.now()..., displayedComponents: .date)
                                .environment(\.locale, french)
                                .rowStyle()
                        }
                        note("Les révisions ne dépassent jamais la veille de l’examen.")

                        section("Rappel")
                        Toggle("Un rappel chaque jour", isOn: reminder).rowStyle().accessibilityIdentifier("reminder")
                        if preferences.reminder {
                            DatePicker("Heure", selection: reminderTime, displayedComponents: .hourAndMinute)
                                .environment(\.locale, french)
                                .rowStyle()
                        }
                        if refused { note("Les notifications sont coupées pour Trois points. Tu peux les autoriser dans les Réglages de l’iPhone.") }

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
            .confirmationDialog("Tout remettre à zéro ?", isPresented: $confirming, titleVisibility: .visible) {
                Button("Effacer ma progression", role: .destructive) {
                    model.reset()
                    dismiss()
                }
                Button("Annuler", role: .cancel) {}
            } message: {
                Text("Tes questions solides, ta date d’examen et le rappel seront effacés.")
            }
        }
        .onAppear { if model.debugScreen == "sources" { path = ["sources"] } }
    }

    private var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "" }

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
                Text("Les questions et leurs réponses officielles viennent de la banque des vérifications du permis B publiée par la Délégation à la sécurité routière, édition de janvier 2018. Les reformulations et les explications sont de Trois points. L’app est indépendante de l’administration.")
                Text("Les points à cocher et les dessins de la voiture ont été faits pour cette application.")
                Text("Une règle peut avoir changé depuis cette édition : en cas de doute, demande à ton moniteur.")
                Hairline()
                Text("Ta progression reste sur ton iPhone. L’application ne collecte rien, ne contient ni publicité ni mesure d’audience, et fonctionne sans connexion.")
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
