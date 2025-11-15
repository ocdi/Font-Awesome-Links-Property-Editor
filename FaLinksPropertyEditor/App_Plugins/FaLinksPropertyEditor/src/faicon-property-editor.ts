import type { UmbPropertyEditorUiElement } from "@umbraco-cms/backoffice/extension-registry";
import { css, customElement, html, property, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { UMB_MODAL_MANAGER_CONTEXT, UmbModalManagerContext, type UmbModalContext } from "@umbraco-cms/backoffice/modal";
import { UmbPropertyValueChangeEvent, type UmbPropertyEditorConfigCollection } from "@umbraco-cms/backoffice/property-editor";
import type { FaIconPickerModalValue } from "./faicon-picker-modal";

export interface FaIconItem {
  className: string;
  svg: string;
  label: string;
  deletePrompt?: boolean;
}

@customElement("faicon-property-editor")
export class FaIconPropertyEditorElement extends UmbLitElement implements UmbPropertyEditorUiElement {
  @property({ attribute: false })
  value: FaIconItem[] = [];

  @property({ attribute: false })
  config?: UmbPropertyEditorConfigCollection;

  @state()
  private _minNumber?: number;

  @state()
  private _maxNumber?: number;

  @state()
  private _draggedIndex: number | null = null;

  private _modalManagerContext?: UmbModalManagerContext;

  constructor() {
    super();
    this.consumeContext(UMB_MODAL_MANAGER_CONTEXT, (instance) => {
      this._modalManagerContext = instance;
    });
  }

  connectedCallback() {
    super.connectedCallback();
    this.#ensureValue();
    this.#applyConfig();
  }

  protected updated(changedProperties: Map<string | number | symbol, unknown>): void {
    super.updated(changedProperties);

    if (changedProperties.has("config")) {
      this.#applyConfig();
    }
    if (!this.value.length && this._minNumber && this._minNumber > 0) {
      this.#ensureMinimumItems();
    }
  }

  #ensureValue() {
    if (!Array.isArray(this.value)) {
      this.value = [];
    }
    if (!this.value.length) {
      this.#add();
    }
  }

  #ensureMinimumItems() {
    if (!this._minNumber) return;
    const deficit = this._minNumber - this.value.length;
    if (deficit <= 0) return;

    const supplemented = [...this.value, ...Array.from({ length: deficit }, () => ({ className: "", svg: "", label: "" }))];
    this.#updateValue(supplemented, false);
  }

  #applyConfig() {
    if (!this.config) {
      this._minNumber = undefined;
      this._maxNumber = undefined;
      return;
    }

    const minValue = this.config.getValueByAlias("minNumber");
    const maxValue = this.config.getValueByAlias("maxNumber");
    this._minNumber = typeof minValue === "number" ? minValue : Number(minValue) || undefined;
    this._maxNumber = typeof maxValue === "number" ? maxValue : Number(maxValue) || undefined;
  }

  #add() {
    const newItem: FaIconItem = {
      className: "",
      svg: "",
      label: "",
    };
    this.#updateValue([...this.value, newItem]);
  }

  #remove(index: number) {
    this.#updateValue(this.value.filter((_, i) => i !== index));
  }

  #showPrompt(index: number) {
    this.#updateValue(
      this.value.map((item, i) => (i === index ? { ...item, deletePrompt: true } : item)),
      false
    );
  }

  #hidePrompt(index: number) {
    this.#updateValue(
      this.value.map((item, i) => (i === index ? { ...item, deletePrompt: false } : item)),
      false
    );
  }

  async #openIconPicker(index: number) {
    if (!this._modalManagerContext) return;

    const modalContext = this._modalManagerContext.open<Record<string, never>, FaIconPickerModalValue>(this, "FaIcon.Picker.Modal", {
      data: {},
    }) as UmbModalContext<Record<string, never>, FaIconPickerModalValue>;

    try {
      const result = await modalContext.onSubmit();
      if (!result) return;

      this.#updateValue(
        this.value.map((item, i) =>
          i === index
            ? {
                ...item,
                svg: result.svg,
                className: result.className,
                label: result.label,
              }
            : item
        )
      );
    } catch {
      // Modal was cancelled; nothing to update.
    }
  }

  #onDragStart(e: DragEvent, index: number) {
    this._draggedIndex = index;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
    }
  }

  #onDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
  }

  #onDrop(e: DragEvent, dropIndex: number) {
    e.preventDefault();

    if (this._draggedIndex === null || this._draggedIndex === dropIndex) {
      return;
    }

    const newValue = [...this.value];
    const [draggedItem] = newValue.splice(this._draggedIndex, 1);
    newValue.splice(dropIndex, 0, draggedItem);

    this.#updateValue(newValue);
    this._draggedIndex = null;
  }

  #dispatchChangeEvent() {
    this.dispatchEvent(new UmbPropertyValueChangeEvent());
  }

  #handleIconClick(event: Event, index: number) {
    event.preventDefault();
    this.#openIconPicker(index);
  }

  #handleAddClick(event: Event) {
    event.preventDefault();
    this.#add();
  }

  #updateValue(nextValue: FaIconItem[], notify: boolean = true) {
    this.value = nextValue;
    if (notify) {
      this.#dispatchChangeEvent();
    }
  }

  #getValidationMessage(): string | null {
    if (this._minNumber && this.value.length < this._minNumber) {
      return `You need to add at least ${this._minNumber} items`;
    }
    if (this._maxNumber && this.value.length > this._maxNumber) {
      return `You can only have ${this._maxNumber} items selected`;
    }
    return null;
  }

  #getHelpText(): string {
    if (this._minNumber && this._maxNumber) {
      if (this._minNumber === this._maxNumber) {
        const remaining = this._minNumber - this.value.length;
        return remaining > 0 ? `Add ${remaining} item(s)` : "";
      }
      return this.value.length < this._maxNumber
        ? `Add between ${this._minNumber} and ${this._maxNumber} items`
        : `You can only have ${this._maxNumber} items selected`;
    }
    if (this._maxNumber) {
      return this.value.length < this._maxNumber ? `Add up to ${this._maxNumber} items` : `You can only have ${this._maxNumber} items selected`;
    }
    if (this._minNumber && this.value.length < this._minNumber) {
      return `Add at least ${this._minNumber} item(s)`;
    }
    return "";
  }

  render() {
    const validationMessage = this.#getValidationMessage();
    const helpText = this.#getHelpText();
    const canAdd = !this._maxNumber || this.value.length < this._maxNumber;
    const isSortable = this.value.length > 1;

    return html`
      <div class="falinks-propertyeditor">
        <div class="list-view-falinks">
          ${this.value.map(
            (item, index) => html`
              <div
                class="list-view-falink list-view-falink-single"
                ?draggable=${isSortable}
                @dragstart=${(event: DragEvent) => this.#onDragStart(event, index)}
                @dragover=${this.#onDragOver}
                @drop=${(event: DragEvent) => this.#onDrop(event, index)}
              >
                ${isSortable ? html` <i class="list-view-falink__sort-handle icon-navigation"></i> ` : ""}
                ${!item.svg
                  ? html`
                      <div class="list-view-falink__icon-add list-view-falink__icon-view-wide">
                        <a href="#" @click=${(event: Event) => this.#handleIconClick(event, index)}> <i class="icon icon-add"></i> Icon </a>
                      </div>
                    `
                  : html`
                      <div class="list-view-falink__icon-view list-view-falink__icon-view-single">
                        <a href="#" @click=${(event: Event) => this.#handleIconClick(event, index)}>
                          <i .innerHTML="${item.svg}"></i>
                        </a>
                      </div>
                    `}

                <div>
                  <div class="list-view-layout__remove">
                    <i class="icon-trash" @click="${() => this.#showPrompt(index)}"></i>
                    ${item.deletePrompt
                      ? html`
                          <div class="confirm-action">
                            <button @click="${() => this.#remove(index)}" class="btn btn-danger btn-xs">Delete</button>
                            <button @click="${() => this.#hidePrompt(index)}" class="btn btn-default btn-xs">Cancel</button>
                          </div>
                        `
                      : ""}
                  </div>
                </div>
              </div>
            `
          )}
          ${canAdd
            ? html`
                <a href="#" class="list-view-add-layout umb-block-list__create-button" @click=${(event: Event) => this.#handleAddClick(event)}> Add content </a>
              `
            : ""}
          ${validationMessage ? html` <div class="help-inline error">${validationMessage}</div> ` : ""}
          ${helpText ? html` <div class="umb-contentpicker__min-max-help">${helpText}</div> ` : ""}
        </div>
      </div>
    `;
  }

  static styles = css`
    :host {
      display: block;
    }

    .falinks-propertyeditor {
      max-width: 1024px;
    }

    .list-view-falinks {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .list-view-falink {
      display: flex;
      justify-content: flex-start;
      align-items: center;
      padding: 10px 15px;
      background: #fff;
      border: 1px solid #e9e9eb;
      border-radius: 3px;
      gap: 15px;
    }

    .list-view-falink__sort-handle {
      font-size: 14px;
      color: #d8d7d9;
      cursor: move;
    }

    .list-view-falink__icon-add {
      border: 1px dashed #bbbabf;
      padding: 5px 15px;
      flex: 0 1 10%;
      border-radius: 3px;
    }

    .list-view-falink__icon-add a {
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      color: inherit;
    }

    .list-view-falink__icon-add a:hover {
      color: #2152a3;
    }

    .list-view-falink__icon-add i {
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .list-view-falink__icon-view-single {
      flex: 0 0 auto;
      width: auto;
      min-width: 35px;
      align-items: center;
      justify-content: center;
      min-height: 35px;
      background-color: #fee4e1;
      border-radius: 3px;
      padding: 5px 8px;
    }

    .list-view-falink__icon-view-single a {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .list-view-falink__icon-view-single i {
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .list-view-falink__icon-view-single i svg {
      fill: #2152a3;
      height: 100%;
    }

    .list-view-layout__remove {
      position: relative;
    }

    .icon-trash {
      cursor: pointer;
      color: #d42054;
    }

    .icon-trash:hover {
      color: #a01840;
    }

    .confirm-action {
      position: absolute;
      right: 0;
      top: 100%;
      background: white;
      border: 1px solid #e9e9eb;
      border-radius: 3px;
      padding: 5px;
      display: flex;
      gap: 5px;
      z-index: 10;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .btn {
      padding: 4px 8px;
      border-radius: 3px;
      border: 1px solid;
      cursor: pointer;
      font-size: 12px;
    }

    .btn-danger {
      background: #d42054;
      color: white;
      border-color: #d42054;
    }

    .btn-default {
      background: white;
      color: #333;
      border-color: #ccc;
    }

    .list-view-add-layout {
      display: inline-block;
      padding: 10px 15px;
      background: #f6f4f4;
      border-radius: 3px;
      text-decoration: none;
      font-weight: 700;
      margin-top: 8px;
    }

    .list-view-add-layout:hover {
      background: #e9e9eb;
    }

    .help-inline {
      padding: 10px;
      margin-top: 8px;
      border-radius: 3px;
    }

    .help-inline.error {
      background: #fee4e1;
      color: #d42054;
    }

    .umb-contentpicker__min-max-help {
      margin-top: 8px;
      color: #666;
      font-size: 13px;
    }

    a {
      color: #2152a3;
    }

    a:hover {
      text-decoration: none;
    }
  `;
}

export default FaIconPropertyEditorElement;

declare global {
  interface HTMLElementTagNameMap {
    "faicon-property-editor": FaIconPropertyEditorElement;
  }
}
