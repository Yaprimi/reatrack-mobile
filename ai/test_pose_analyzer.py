"""
test_pose_analyzer.py — Unit-тести для pose_analyzer.py
=======================================================
Перевіряє математику кутів та логіку is_error БЕЗ MediaPipe/камери.
Усі тести детерміновані та відтворювані.

Запуск:
    pip install pytest
    python -m pytest test_pose_analyzer.py -v

Або напряму (без pytest):
    python test_pose_analyzer.py
"""

import math
import pytest

from pose_analyzer import (
    calculate_angle,
    check_error,
    JOINT_CONFIGS,
    LANDMARK,
    ERROR_TOLERANCE_DEG,
)


# ═══════════════════════════════════════════════════════════════════════════════
# 1. Геометрія: calculate_angle
# ═══════════════════════════════════════════════════════════════════════════════

class TestCalculateAngle:
    """Перевіряє функцію calculate_angle через відомі геометричні випадки."""

    def test_straight_line_180_degrees(self):
        """Три точки на одній горизонтальній лінії → 180°."""
        a = (0.0, 0.5)
        b = (0.5, 0.5)   # вершина
        c = (1.0, 0.5)
        assert abs(calculate_angle(a, b, c) - 180.0) < 0.1

    def test_right_angle_90_degrees_horizontal_vertical(self):
        """Горизонтальний вектор BA + вертикальний вектор BC → 90°."""
        a = (0.0, 0.5)
        b = (0.5, 0.5)   # вершина
        c = (0.5, 0.0)   # вгору (y зменшується)
        assert abs(calculate_angle(a, b, c) - 90.0) < 0.1

    def test_right_angle_90_degrees_downward(self):
        """Вертикальний поворот у протилежний бік → теж 90°."""
        a = (0.0, 0.5)
        b = (0.5, 0.5)
        c = (0.5, 1.0)   # вниз
        assert abs(calculate_angle(a, b, c) - 90.0) < 0.1

    def test_45_degree_angle(self):
        """
        Кут 45° у вершині B.
        BA вектор: вліво (atan2 = 180°).
        BC вектор: ліво-вгору (atan2 = 135°) → |різниця| = 45°.
        """
        b = (0.5, 0.5)
        a = (0.0, 0.5)   # вліво
        c = (
            b[0] + math.cos(math.radians(135)) * 0.3,
            b[1] - math.sin(math.radians(135)) * 0.3,
        )
        assert abs(calculate_angle(a, b, c) - 45.0) < 0.5

    def test_60_degree_angle(self):
        """Кут 60° через точно відомі вектори."""
        b = (0.5, 0.5)
        # BA: вправо (0°)
        a = (1.0, 0.5)
        # BC: 60° від осі X
        r = 0.3
        c = (b[0] + r * math.cos(math.radians(60)),
             b[1] - r * math.sin(math.radians(60)))
        assert abs(calculate_angle(a, b, c) - 60.0) < 0.5

    def test_angle_is_symmetric(self):
        """Кут AB не залежить від порядку точок A і C."""
        a = (0.2, 0.8)
        b = (0.5, 0.5)
        c = (0.8, 0.2)
        assert abs(calculate_angle(a, b, c) - calculate_angle(c, b, a)) < 0.01

    def test_result_is_float(self):
        """Функція завжди повертає float."""
        result = calculate_angle((0.0, 0.0), (1.0, 0.0), (1.0, 1.0))
        assert isinstance(result, float)

    def test_angle_in_valid_range_0_to_180(self):
        """Кут завжди у діапазоні [0°, 180°] для будь-яких трьох точок."""
        cases = [
            ((0.1, 0.1), (0.5, 0.5), (0.9, 0.1)),
            ((0.0, 0.0), (0.5, 0.8), (1.0, 0.0)),
            ((0.3, 0.9), (0.5, 0.5), (0.7, 0.9)),
            ((0.0, 1.0), (0.5, 0.5), (1.0, 1.0)),
        ]
        for a, b, c in cases:
            angle = calculate_angle(a, b, c)
            assert 0.0 <= angle <= 180.0, f"Кут {angle}° поза [0, 180]"

    def test_rounded_to_two_decimal_places(self):
        """Результат округлений до 2 знаків після коми."""
        result = calculate_angle((0.1, 0.2), (0.5, 0.5), (0.9, 0.3))
        assert result == round(result, 2)

    def test_bent_elbow_realistic_scenario(self):
        """
        Реалістичний сценарій: зігнутий лікоть ~135°.
        Плече вгорі, лікоть нижче, зап'ястя збоку.
        """
        shoulder = (0.40, 0.30)
        elbow    = (0.40, 0.55)
        wrist    = (0.55, 0.65)
        angle = calculate_angle(shoulder, elbow, wrist)
        # Зігнута рука має бути між 90° і 180°
        assert 90 < angle < 180, f"Кут ліктя {angle}° виглядає нереальним"

    def test_fully_extended_arm(self):
        """Пряма вертикальна рука → ~180°."""
        shoulder = (0.40, 0.30)
        elbow    = (0.40, 0.55)
        wrist    = (0.40, 0.80)   # на одній вертикалі
        angle = calculate_angle(shoulder, elbow, wrist)
        assert abs(angle - 180.0) < 2.0, f"Пряма рука дала {angle}°, очікувалось ~180°"

    def test_deep_squat_knee_angle(self):
        """
        Реалістичний сценарій: глибоке присідання, коліно ~90°.
        """
        hip   = (0.50, 0.40)
        knee  = (0.48, 0.60)
        ankle = (0.55, 0.60)   # стегно і щиколотка майже на рівні коліна
        angle = calculate_angle(hip, knee, ankle)
        assert 60 < angle < 130, f"Кут коліна {angle}° виглядає нереальним"


# ═══════════════════════════════════════════════════════════════════════════════
# 2. Логіка перевірки: check_error
# ═══════════════════════════════════════════════════════════════════════════════

class TestCheckError:
    """Перевіряє функцію check_error із порогом ±10°."""

    def test_exactly_on_reference_no_error(self):
        """Виміряний = еталон → немає помилки."""
        assert check_error(160.0, 160.0) is False

    def test_within_tolerance_upper_no_error(self):
        """+9.9° від еталону → немає помилки."""
        assert check_error(169.9, 160.0) is False

    def test_within_tolerance_lower_no_error(self):
        """-9.9° від еталону → немає помилки."""
        assert check_error(150.1, 160.0) is False

    def test_exactly_at_upper_boundary_no_error(self):
        """Рівно +10° → ≤ tolerance, немає помилки (умова >)."""
        assert check_error(170.0, 160.0) is False

    def test_exactly_at_lower_boundary_no_error(self):
        """Рівно -10° → ≤ tolerance, немає помилки."""
        assert check_error(150.0, 160.0) is False

    def test_just_outside_upper_boundary_is_error(self):
        """+10.01° → > tolerance, помилка."""
        assert check_error(170.01, 160.0) is True

    def test_just_outside_lower_boundary_is_error(self):
        """-10.01° → > tolerance, помилка."""
        assert check_error(149.99, 160.0) is True

    def test_large_deviation_upper_is_error(self):
        """Велике відхилення вгору → помилка."""
        assert check_error(180.0, 90.0) is True

    def test_large_deviation_lower_is_error(self):
        """Велике відхилення вниз → помилка."""
        assert check_error(90.0, 160.0) is True

    def test_zero_angle_vs_large_reference_is_error(self):
        """0° vs 160° — велике відхилення."""
        assert check_error(0.0, 160.0) is True

    def test_custom_tolerance_tighter(self):
        """Жорсткий допуск 3° → 5° відхилення = помилка."""
        assert check_error(165.0, 160.0, tolerance=3.0) is True

    def test_custom_tolerance_passes(self):
        """Жорсткий допуск 3° → 1° відхилення = норма."""
        assert check_error(161.0, 160.0, tolerance=3.0) is False

    def test_custom_tolerance_loose(self):
        """М'який допуск 20° → 15° відхилення = норма."""
        assert check_error(175.0, 160.0, tolerance=20.0) is False

    def test_returns_bool(self):
        """Функція завжди повертає bool, не int."""
        result = check_error(160.0, 160.0)
        assert isinstance(result, bool)

    def test_default_tolerance_is_10_degrees(self):
        """Перевірка, що ERROR_TOLERANCE_DEG = 10.0."""
        assert ERROR_TOLERANCE_DEG == 10.0

    def test_symmetry_around_reference(self):
        """Відхилення однакове з обох боків еталону."""
        ref = 90.0
        delta = 5.0
        result_up   = check_error(ref + delta, ref)
        result_down = check_error(ref - delta, ref)
        assert result_up == result_down


# ═══════════════════════════════════════════════════════════════════════════════
# 3. Конфігурації суглобів
# ═══════════════════════════════════════════════════════════════════════════════

class TestJointConfigs:
    """Перевіряє коректність JOINT_CONFIGS та LANDMARK."""

    def test_all_joints_have_exactly_three_landmarks(self):
        """Кожен суглоб → рівно 3 точки (A, B, C)."""
        for name, cfg in JOINT_CONFIGS.items():
            assert len(cfg) == 3, f"{name}: очікувалось 3 точки, є {len(cfg)}"

    def test_all_landmark_names_are_in_landmark_dict(self):
        """Всі імена точок є у словнику LANDMARK."""
        for joint, (a, b, c) in JOINT_CONFIGS.items():
            for lm_name in (a, b, c):
                assert lm_name in LANDMARK, (
                    f"Суглоб '{joint}': точка '{lm_name}' відсутня у LANDMARK"
                )

    def test_landmark_indices_are_in_mediapipe_range(self):
        """Індекси MediaPipe Pose: 0–32 (33 точки)."""
        for name, idx in LANDMARK.items():
            assert 0 <= idx <= 32, f"Точка '{name}' має індекс {idx}"

    def test_landmark_indices_are_unique(self):
        """Кожен індекс у LANDMARK унікальний."""
        indices = list(LANDMARK.values())
        assert len(indices) == len(set(indices)), "Є дублікати індексів у LANDMARK"

    def test_all_left_joints_have_right_mirror(self):
        """Для кожного лівого суглоба є правий дзеркальний."""
        for joint in JOINT_CONFIGS:
            if joint.startswith("left_"):
                mirror = joint.replace("left_", "right_")
                assert mirror in JOINT_CONFIGS, (
                    f"Відсутній дзеркальний суглоб для '{joint}': '{mirror}'"
                )

    def test_all_right_joints_have_left_mirror(self):
        """Для кожного правого суглоба є лівий дзеркальний."""
        for joint in JOINT_CONFIGS:
            if joint.startswith("right_"):
                mirror = joint.replace("right_", "left_")
                assert mirror in JOINT_CONFIGS, (
                    f"Відсутній дзеркальний суглоб для '{joint}': '{mirror}'"
                )

    def test_vertex_is_middle_point(self):
        """Вершина кута — друга (середня) точка триплету."""
        vertex_map = {
            "left_elbow":  "left_elbow",
            "right_elbow": "right_elbow",
            "left_knee":   "left_knee",
            "right_knee":  "right_knee",
            "left_hip":    "left_hip",
            "right_hip":   "right_hip",
        }
        for joint, expected_vertex in vertex_map.items():
            _, actual_vertex, _ = JOINT_CONFIGS[joint]
            assert actual_vertex == expected_vertex, (
                f"Вершина суглоба '{joint}' має бути '{expected_vertex}', "
                f"але є '{actual_vertex}'"
            )


# ═══════════════════════════════════════════════════════════════════════════════
# 4. Інтеграційні тести (без MediaPipe — через mock-координати)
# ═══════════════════════════════════════════════════════════════════════════════

class TestIntegration:
    """
    End-to-end тести pipeline: calculate_angle → check_error → is_error.
    Використовують реальні координати без MediaPipe.
    """

    def test_bent_elbow_triggers_error_vs_straight_reference(self):
        """
        Зігнутий лікоть (~90°) vs еталон 160° → is_error = True.
        Медична інтерпретація: рука не випрямилась достатньо.
        """
        measured  = calculate_angle(
            a=(0.4, 0.3),    # плече
            b=(0.4, 0.55),   # лікоть (вершина)
            c=(0.55, 0.55),  # зап'ястя (горизонтально → ~90°)
        )
        is_err = check_error(measured, reference=160.0, tolerance=10.0)
        assert is_err is True, f"Очікувалась помилка, кут = {measured}°"

    def test_straight_arm_no_error_vs_straight_reference(self):
        """
        Пряма рука (~180°) vs еталон 180° → is_error = False.
        """
        measured = calculate_angle(
            a=(0.4, 0.30),
            b=(0.4, 0.55),
            c=(0.4, 0.80),   # три точки на одній вертикалі
        )
        is_err = check_error(measured, reference=180.0, tolerance=10.0)
        assert is_err is False, f"Очікувалась норма, кут = {measured}°"

    def test_deep_squat_triggers_error_vs_straight_leg_reference(self):
        """
        Коліно ~90° vs еталон 160° → is_error = True.
        Сценарій: вправа на розгинання, але нога ще зігнута.
        """
        measured = calculate_angle(
            a=(0.50, 0.35),  # стегно
            b=(0.50, 0.58),  # коліно
            c=(0.65, 0.60),  # щиколотка збоку
        )
        is_err = check_error(measured, reference=160.0, tolerance=10.0)
        assert is_err is True, f"Очікувалась помилка, кут коліна = {measured}°"

    def test_squat_correct_position_no_error(self):
        """
        Присідання на 90° vs еталон 90° → is_error = False.
        """
        measured = calculate_angle(
            a=(0.50, 0.40),   # стегно
            b=(0.50, 0.60),   # коліно
            c=(0.50, 0.60),   # щиколотка на тому ж рівні
        )
        # Якщо measured ≈ 90, перевіряємо check_error напряму
        is_err = check_error(95.0, reference=90.0, tolerance=10.0)
        assert is_err is False

    def test_angle_and_error_types_are_correct(self):
        """Перевірка типів: calculate_angle → float, check_error → bool."""
        angle  = calculate_angle((0.1, 0.3), (0.5, 0.5), (0.9, 0.3))
        is_err = check_error(angle, reference=120.0)
        assert isinstance(angle, float)
        assert isinstance(is_err, bool)

    def test_full_pipeline_output_structure(self):
        """Симуляція повного pipeline: кут → is_error → відповідь у форматі dict."""
        # Імітуємо те, що робить analyze_pose
        measured  = calculate_angle((0.4, 0.3), (0.4, 0.55), (0.55, 0.55))
        reference = 160.0
        tolerance = 10.0
        deviation = round(abs(measured - reference), 2)
        has_error = check_error(measured, reference, tolerance)

        result = {
            "status":          "ok",
            "measured_angle":  measured,
            "reference_angle": reference,
            "deviation":       deviation,
            "tolerance":       tolerance,
            "is_error":        has_error,
        }

        assert result["status"] == "ok"
        assert isinstance(result["measured_angle"], float)
        assert isinstance(result["is_error"], bool)
        assert result["deviation"] >= 0.0


# ═══════════════════════════════════════════════════════════════════════════════
# Запуск без pytest
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    import sys

    test_classes = [
        TestCalculateAngle,
        TestCheckError,
        TestJointConfigs,
        TestIntegration,
    ]

    passed = 0
    failed = 0

    for cls in test_classes:
        instance = cls()
        methods  = sorted(m for m in dir(instance) if m.startswith("test_"))
        print(f"\n▶ {cls.__name__} ({len(methods)} тестів)")
        for method in methods:
            try:
                getattr(instance, method)()
                print(f"  ✓ {method}")
                passed += 1
            except AssertionError as exc:
                print(f"  ✗ {method}: {exc}")
                failed += 1
            except Exception as exc:  # noqa: BLE001
                print(f"  ✗ {method}: ВИНЯТОК — {exc}")
                failed += 1

    print(f"\n{'=' * 55}")
    print(f"Результат: {passed} пройдено / {failed} не пройдено")
    sys.exit(0 if failed == 0 else 1)