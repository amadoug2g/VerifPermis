import Foundation
import UserNotifications

/// One quiet notification a day, only if asked for.
enum Reminder {
    static let id = "daily"

    /// Asks for permission the first time. False if the person said no.
    static func schedule(minute: Int) async -> Bool {
        let center = UNUserNotificationCenter.current()
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return false }
        let content = UNMutableNotificationContent()
        content.title = "100 Vérifs"
        content.body = "Cinq minutes ? Fais un scénario."
        content.sound = .default
        let when = DateComponents(hour: minute / 60, minute: minute % 60)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: true))
        center.removePendingNotificationRequests(withIdentifiers: [id])
        return (try? await center.add(request)) != nil
    }

    static func cancel() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
    }
}

/// The one-off question of the evening after the exam. It never asks for a permission: it is only
/// planned while the daily reminder, already allowed, is on.
protocol Notices: Sendable {
    /// Replaces what was planned. Nil cancels.
    func planResult(_ when: DateComponents?)
}

struct SystemNotices: Notices {
    static let id = "exam-result"

    func planResult(_ when: DateComponents?) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Self.id])
        guard let when else { return }
        let content = UNMutableNotificationContent()
        content.title = "100 Vérifs"
        content.body = "Aux vérifications, combien de points sur 3 ?"
        content.sound = .default
        center.add(UNNotificationRequest(identifier: Self.id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
    }
}

struct NoNotices: Notices {
    func planResult(_ when: DateComponents?) {}
}
