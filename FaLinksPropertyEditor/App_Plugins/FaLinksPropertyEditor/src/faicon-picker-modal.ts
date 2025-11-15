import { css, customElement, html, state } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";

interface IconData {
  label: string;
  svg: {
    [key: string]: {
      raw: string;
    };
  };
  search: {
    terms: string[];
  };
}

interface IconResult {
  label: string;
  svg: string;
  terms: string[];
  className: string;
}

const styles = {
  brands: "fab",
  solid: "fas",
  regular: "far",
};

type FaIconPickerModalData = Record<string, never>;

export interface FaIconPickerModalValue {
  svg: string;
  className: string;
  label: string;
}

@customElement("faicon-picker-modal")
export class FaIconPickerModalElement extends UmbModalBaseElement<FaIconPickerModalData, FaIconPickerModalValue> {
  @state()
  private _searchTerm = "";

  @state()
  private _results: IconResult[] = [];

  @state()
  private _allIcons: IconResult[] = [];

  @state()
  private _loading = false;

  async connectedCallback(): Promise<void> {
    super.connectedCallback();
    await this.#loadIcons();
  }

  async #loadIcons(): Promise<void> {
    this._loading = true;
    try {
      const response = await fetch("/App_Plugins/FaLinksPropertyEditor/icons.json");
      const data: Record<string, IconData> = await response.json();

      const results: IconResult[] = [];

      Object.entries(data).forEach(([iconKey, icon]) => {
        Object.entries(icon.svg).forEach(([iconCatKey, iconCat]) => {
          const className = this.#getClassName(iconCatKey, iconKey);
          const terms = [...icon.search.terms, icon.label];

          results.push({
            label: icon.label,
            svg: iconCat.raw,
            terms: terms,
            className: className,
          });
        });
      });

      this._allIcons = results;
      this._results = results;
    } catch (error) {
      // Surface a basic message while logging the raw error for troubleshooting.
      console.error("Failed to load icons:", error);
      this._results = [];
    } finally {
      this._loading = false;
    }
  }

  #getClassName(iconCat: string, iconName: string): string {
    const prefix = styles[iconCat as keyof typeof styles] || "fas";
    return `${prefix} fa-${iconName}`;
  }

  #onSearchInput(e: Event) {
    const input = e.target as HTMLInputElement;
    this._searchTerm = input.value.toLowerCase();
    this.#filterIcons();
  }

  #filterIcons() {
    if (!this._searchTerm) {
      this._results = this._allIcons;
      return;
    }

    this._results = this._allIcons.filter((icon) => {
      return icon.terms.some((term) => term.toLowerCase().includes(this._searchTerm)) || icon.label.toLowerCase().includes(this._searchTerm);
    });
  }

  #selectIcon(icon: IconResult) {
    this.modalContext?.updateValue({
      svg: icon.svg,
      className: icon.className,
      label: icon.label,
    });
    this._submitModal();
  }

  #close() {
    this._rejectModal();
  }

  render() {
    return html`
      <umb-body-layout headline="Font Awesome Icon Search">
        <div id="main">
          <div class="search-container">
            <input
              id="falinks-search"
              type="text"
              class="search-input"
              placeholder="Search icons..."
              .value="${this._searchTerm}"
              @input="${this.#onSearchInput}"
              autofocus
            />
          </div>

          ${this._loading
            ? html` <div class="loading">Loading icons...</div> `
            : html`
                <div class="icons-grid">
                  ${this._results.map(
                    (icon) => html`
                      <div class="icon-item" @click="${() => this.#selectIcon(icon)}">
                        <div class="icon-svg" .innerHTML="${icon.svg}"></div>
                        <div class="icon-label">${icon.label}</div>
                      </div>
                    `
                  )}
                  ${this._results.length === 0 ? html` <div class="no-results">No icons found</div> ` : ""}
                </div>
              `}
        </div>

        <div slot="actions">
          <uui-button label="Close" @click="${this.#close}">Close</uui-button>
        </div>
      </umb-body-layout>
    `;
  }

  static styles = css`
    :host {
      display: block;
      height: 100%;
    }

    #main {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 20px;
      box-sizing: border-box;
    }

    .search-container {
      margin-bottom: 20px;
    }

    .search-input {
      width: 100%;
      padding: 10px 15px;
      font-size: 14px;
      border: 1px solid #e9e9eb;
      border-radius: 3px;
      box-sizing: border-box;
    }

    .search-input:focus {
      outline: none;
      border-color: #2152a3;
    }

    .loading {
      text-align: center;
      padding: 40px;
      color: #666;
    }

    .icons-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
      gap: 10px;
      overflow-y: auto;
      flex: 1;
    }

    .icon-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 15px 10px;
      border: 1px solid #e9e9eb;
      border-radius: 3px;
      cursor: pointer;
      transition: all 0.2s;
      background: white;
    }

    .icon-item:hover {
      border-color: #2152a3;
      background: #f6f4f4;
      transform: translateY(-2px);
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .icon-svg {
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
    }

    .icon-svg svg {
      max-width: 100%;
      max-height: 100%;
      fill: #2152a3;
    }

    .icon-label {
      font-size: 11px;
      text-align: center;
      color: #666;
      word-break: break-word;
    }

    .no-results {
      grid-column: 1 / -1;
      text-align: center;
      padding: 40px;
      color: #666;
    }
  `;
}

export default FaIconPickerModalElement;

declare global {
  interface HTMLElementTagNameMap {
    "faicon-picker-modal": FaIconPickerModalElement;
  }
}
