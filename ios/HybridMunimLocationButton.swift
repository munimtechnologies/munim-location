//
//  HybridMunimLocationButton.swift
//  munim-location
//
//  `LocationButton`: Apple's CLLocationButton (iOS 15+). A tap grants
//  when-in-use access for this app session; iOS confirms with an alert the
//  first time only. The system draws and checks the button: it ignores taps
//  while the button is covered, clipped, or hard to read.
//

import CoreLocation
import CoreLocationUI
import Foundation
import NitroModules
import UIKit

final class HybridMunimLocationButton: HybridMunimLocationButtonSpec {
    private let container = LocationButtonContainer()
    var view: UIView { container }

    var label: LocationButtonLabel = .currentlocation
    var icon: LocationButtonIcon = .arrowfilled
    var backgroundColor = ""
    var textColor = ""
    // Android only: iOS tints the text and the arrow together (`textColor`)
    // and CLLocationButton has no border or pressed shape.
    var iconColor = ""
    var strokeColor = ""
    var strokeWidth: Double = 0
    var pressedCornerRadius: Double = 0
    var fallbackLabel = ""
    var cornerRadius: Double = 0
    var fontSize: Double = 0
    var onPermissionResult: ((_ granted: Bool) -> Void)?
    var onError: ((_ message: String) -> Void)?

    override init() {
        super.init()
        container.onTap = { [weak self] in
            MunimLocationCore.shared.locationButtonTapped { granted in
                self?.onPermissionResult?(granted)
            }
        }
    }

    func afterUpdate() {
        guard #available(iOS 15.0, *) else {
            onError?("E_UNSUPPORTED: LocationButton needs iOS 15")
            return
        }
        container.apply(
            label: Self.nativeLabel(label),
            icon: Self.nativeIcon(icon, label: label),
            background: Self.color(backgroundColor) ?? .systemBlue,
            tint: Self.color(textColor) ?? .white,
            cornerRadius: CGFloat(cornerRadius),
            fontSize: CGFloat(fontSize)
        )
    }

    @available(iOS 15.0, *)
    private static func nativeLabel(_ label: LocationButtonLabel) -> CLLocationButtonLabel {
        switch label {
        case .none: return .none
        case .currentlocation, .usecurrentlocation, .nearmylocation, .nearyourlocation: return .currentLocation
        case .sendcurrentlocation: return .sendCurrentLocation
        case .sendmycurrentlocation: return .sendMyCurrentLocation
        case .sharecurrentlocation: return .shareCurrentLocation
        case .sharemycurrentlocation: return .shareMyCurrentLocation
        }
    }

    /// CLLocationButton must show an arrow when it has no text.
    @available(iOS 15.0, *)
    private static func nativeIcon(_ icon: LocationButtonIcon, label: LocationButtonLabel) -> CLLocationButtonIcon {
        switch icon {
        case .none: return label == .none ? .arrowFilled : .none
        case .arrowfilled: return .arrowFilled
        case .arrowoutline: return .arrowOutline
        }
    }

    /// `#AARRGGBB`, as `src/LocationButton.tsx` writes it.
    private static func color(_ hex: String) -> UIColor? {
        guard hex.count == 9, hex.hasPrefix("#"), let value = UInt32(hex.dropFirst(), radix: 16) else { return nil }
        return UIColor(
            red: CGFloat((value >> 16) & 0xff) / 255,
            green: CGFloat((value >> 8) & 0xff) / 255,
            blue: CGFloat(value & 0xff) / 255,
            alpha: CGFloat(value >> 24) / 255
        )
    }
}

private final class LocationButtonContainer: UIView {
    var onTap: (() -> Void)?
    private var button: UIControl?

    @available(iOS 15.0, *)
    func apply(
        label: CLLocationButtonLabel,
        icon: CLLocationButtonIcon,
        background: UIColor,
        tint: UIColor,
        cornerRadius: CGFloat,
        fontSize: CGFloat
    ) {
        let button: CLLocationButton
        if let existing = self.button as? CLLocationButton {
            button = existing
        } else {
            button = CLLocationButton(frame: bounds)
            button.addTarget(self, action: #selector(tapped), for: .touchUpInside)
            addSubview(button)
            self.button = button
        }
        // Text and arrow must never both be missing, also between the two sets.
        if button.icon != icon, icon != .none { button.icon = icon }
        if button.label != label { button.label = label }
        if button.icon != icon { button.icon = icon }
        button.backgroundColor = background
        button.tintColor = tint
        button.cornerRadius = cornerRadius
        if fontSize > 0 { button.fontSize = fontSize }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        button?.frame = bounds
    }

    @objc private func tapped() {
        onTap?()
    }
}
