import { AvatarSection } from '../components/avatar-section'
import { AvatarStackSection } from '../components/avatar-stack-section'
import { BadgeSection } from '../components/badge-section'
import { BarChartSection } from '../components/bar-chart-section'
import { ButtonSection } from '../components/button-section'
import { CardSection } from '../components/card-section'
import { CheckboxGridSection } from '../components/checkbox-grid-section'
import { ComboboxFieldSection } from '../components/combobox-field-section'
import { ConfirmDialogSection } from '../components/confirm-dialog-section'
import { DateFieldSection } from '../components/date-field-section'
import { DialogSection } from '../components/dialog-section'
import { EmptyStateSection } from '../components/empty-state-section'
import { FileDropZoneSection } from '../components/file-drop-zone-section'
import { HighlightSection } from '../components/highlight-section'
import { LabelChipSection } from '../components/label-chip-section'
import { LineChartSection } from '../components/line-chart-section'
import { LoadErrorSection } from '../components/load-error-section'
import { MenuSection } from '../components/menu-section'
import { MultiSelectFieldSection } from '../components/multi-select-field-section'
import { PasswordFieldSection } from '../components/password-field-section'
import { PopoverChipSection } from '../components/popover-chip-section'
import { ScrollTableSection } from '../components/scroll-table-section'
import { SegmentedSwitchSection } from '../components/segmented-switch-section'
import { SelectFieldSection } from '../components/select-field-section'
import { SkeletonSection } from '../components/skeleton-section'
import { SpinnerSection } from '../components/spinner-section'
import { SwitchSection } from '../components/switch-section'
import { TextareaFieldSection } from '../components/textarea-field-section'
import { TextFieldSection } from '../components/text-field-section'
import { ToastSection } from '../components/toast-section'
import { TooltipSection } from '../components/tooltip-section'
import { VisuallyHiddenSection } from '../components/visually-hidden-section'
import type { ShowcaseSectionDefinition } from '../types'

export const SHOWCASE_SECTIONS: readonly ShowcaseSectionDefinition[] = [
  { id: 'button', components: ['Button'], Section: ButtonSection },
  { id: 'text-field', components: ['TextField'], Section: TextFieldSection },
  {
    id: 'password-field',
    components: ['PasswordField'],
    Section: PasswordFieldSection,
  },
  {
    id: 'textarea-field',
    components: ['TextareaField'],
    Section: TextareaFieldSection,
  },
  { id: 'select-field', components: ['SelectField'], Section: SelectFieldSection },
  {
    id: 'combobox-field',
    components: ['ComboboxField'],
    Section: ComboboxFieldSection,
  },
  {
    id: 'multi-select-field',
    components: ['MultiSelectField'],
    Section: MultiSelectFieldSection,
  },
  {
    id: 'file-drop-zone',
    components: ['FileDropZone'],
    Section: FileDropZoneSection,
  },
  { id: 'date-field', components: ['DateField'], Section: DateFieldSection },
  {
    id: 'segmented-switch',
    components: ['SegmentedSwitch'],
    Section: SegmentedSwitchSection,
  },
  { id: 'switch', components: ['Switch'], Section: SwitchSection },
  {
    id: 'checkbox-grid',
    components: ['CheckboxGrid'],
    Section: CheckboxGridSection,
  },
  { id: 'dialog', components: ['Dialog'], Section: DialogSection },
  {
    id: 'confirm-dialog',
    components: ['ConfirmDialog'],
    Section: ConfirmDialogSection,
  },
  {
    id: 'menu',
    components: ['Menu', 'MenuGroup', 'MenuItem', 'MenuItemRadio'],
    Section: MenuSection,
  },
  { id: 'popover-chip', components: ['PopoverChip'], Section: PopoverChipSection },
  { id: 'tooltip', components: ['Tooltip'], Section: TooltipSection },
  { id: 'toast', components: ['Toast'], Section: ToastSection },
  { id: 'card', components: ['Card'], Section: CardSection },
  { id: 'badge', components: ['Badge'], Section: BadgeSection },
  { id: 'label-chip', components: ['LabelChip'], Section: LabelChipSection },
  { id: 'avatar', components: ['Avatar'], Section: AvatarSection },
  { id: 'avatar-stack', components: ['AvatarStack'], Section: AvatarStackSection },
  { id: 'empty-state', components: ['EmptyState'], Section: EmptyStateSection },
  { id: 'load-error', components: ['LoadError'], Section: LoadErrorSection },
  {
    id: 'skeleton',
    components: ['Skeleton', 'SkeletonList'],
    Section: SkeletonSection,
  },
  { id: 'spinner', components: ['Spinner'], Section: SpinnerSection },
  { id: 'highlight', components: ['Highlight'], Section: HighlightSection },
  { id: 'scroll-table', components: ['ScrollTable'], Section: ScrollTableSection },
  {
    id: 'visually-hidden',
    components: ['VisuallyHidden'],
    Section: VisuallyHiddenSection,
  },
  { id: 'bar-chart', components: ['BarChart'], Section: BarChartSection },
  { id: 'line-chart', components: ['LineChart'], Section: LineChartSection },
]
