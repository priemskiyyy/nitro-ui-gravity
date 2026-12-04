/** Where the control bar sits below the safe area, and how tall it is. */
export const CONTROL_BAR_TOP = 8;
export const CONTROL_BAR_HEIGHT = 48;

/** Where the screen switcher sits below the safe area, under the control bar, and how tall it is. */
export const SWITCHER_TOP = CONTROL_BAR_TOP + CONTROL_BAR_HEIGHT + 8;
export const SWITCHER_HEIGHT = 40;

/** Where a screen's own content starts below the safe area, clear of both bars. */
export const CONTENT_TOP = SWITCHER_TOP + SWITCHER_HEIGHT + 16;
