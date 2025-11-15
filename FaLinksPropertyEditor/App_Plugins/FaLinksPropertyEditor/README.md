# Font Awesome Property Editor for Umbraco 14

This package has been migrated from Umbraco 12 (AngularJS) to Umbraco 14 (Lit/Web Components).

## What Changed

### Architecture
- **AngularJS ? Lit Web Components**: The property editor now uses modern web components built with Lit
- **New Manifest Format**: `package.manifest` ? `umbraco-package.json` with new extension system
- **TypeScript**: All JavaScript code has been rewritten in TypeScript
- **Build System**: Uses Vite for bundling

### File Structure
```
App_Plugins/FaLinksPropertyEditor/
??? src/
?   ??? faicon-property-editor.ts       (Property editor component)
?   ??? faicon-picker-modal.ts          (Icon picker modal)
??? dist/                                (Built files - generated)
??? umbraco-package.json                 (New manifest format)
??? package.json
??? tsconfig.json
??? vite.config.ts
??? icons.json                           (Font Awesome icons data)
```

## Setup Instructions

### 1. Install Dependencies
Navigate to the `App_Plugins/FaLinksPropertyEditor` directory and run:

```bash
npm install
```

### 2. Build the TypeScript Files
```bash
npm run build
```

This will compile the TypeScript files and bundle them into the `dist` folder.

For development with auto-rebuild:
```bash
npm run dev
```

### 3. Update Umbraco Package References
The `.csproj` file has been updated to reference Umbraco 14:
```xml
<PackageReference Include="Umbraco.Cms.Web.Website" Version="14.0.0" />
<PackageReference Include="Umbraco.Cms.Web.BackOffice" Version="14.0.0" />
```

### 4. Remove Old Files (Optional)
The following files are no longer needed:
- `package.manifest` (replaced by `umbraco-package.json`)
- `faicon.propertyeditor.html`
- `js/faicon.propertyeditor.controller.js`
- `js/falinks.picker.controller.js`

## Current Status

? **Ported**: FaIcon Property Editor (the file you had open)
? **Not Yet Ported**: 
- FaLinks Property Editor (full links editor with icon, URL, dropdowns)
- FaIconButtons Property Editor (button selector)

## Features Implemented

- ? Add/remove icon items
- ? Min/Max item validation
- ? Drag and drop sorting
- ? Icon picker modal with search
- ? SVG icon rendering
- ? Confirmation prompts for deletion

## API Changes

### Property Editor Element
The property editor now implements `UmbPropertyEditorUiElement` interface:

```typescript
@customElement('faicon-property-editor')
export class FaIconPropertyEditorElement extends LitElement implements UmbPropertyEditorUiElement
```

### Modal System
The modal system uses the new Umbraco 14 modal manager:

```typescript
const modalContext = this._modalManagerContext.open(this, 'FaIcon.Picker.Modal', {
  data: {}
});
```

### Configuration
Configuration is now accessed via:

```typescript
this.config.getValueByAlias('minNumber')
```

## Migration Notes

### Value Format
The value format remains the same for backward compatibility:

```json
[
  {
    "className": "fas fa-home",
    "svg": "<svg>...</svg>",
    "label": "Home"
  }
]
```

### CSS
The CSS has been moved inline to the Lit component's `static styles` property for better encapsulation.

## Testing

After building:
1. Restart your Umbraco site
2. Create a new Data Type using "Font Awesome Icon"
3. Add it to a Document Type
4. Test adding, removing, and sorting icons
5. Verify min/max validation works

## Next Steps

To complete the full migration, you would need to port:

1. **FaLinks Property Editor** - The full editor with links and dropdown options
2. **FaIconButtons Property Editor** - The button selector variant
3. **Pre-value editors** - For configuring dropdown options

Would you like me to port these additional components as well?
