# Template Generation Feature Analysis

This document provides a comprehensive analysis of the template generation feature found in Vansh's folder (`vanshref`). It details all components, services, and integrations needed to implement this feature.

## Overview

The template generation feature allows users to:
1. Generate brand templates using AI (Mistral Agents API with image generation)
2. Provide custom prompts/instructions for template generation
3. View generated templates in the add-on UI
4. Apply templates directly to Adobe Express canvas
5. Download templates as PNG images
6. Include templates in the generated Brand Usage Guidelines PDF

---

## Feature Architecture

### 1. **UI Components** (`src/ui/components/App.tsx`)

#### State Management
- `templatePrompt` (string): User's custom instructions for template generation
- `isGeneratingTemplate` (boolean): Loading state during template generation
- `referenceImageBase64` (string): Base64 encoded reference image (required for generation)
- `brandKit.layoutTemplates` (LayoutTemplate[]): Array of generated templates

#### UI Sections

**A. Template Generation Section** (Lines ~1204-1274)
- Located in the brand kit preview area
- Contains:
  - Textarea for custom template instructions (optional)
  - "Generate Template" button
  - Progress indicator showing generation status
- Styled with light blue background (`#f0f7ff`)
- Button disabled when:
  - Template is being generated
  - No reference image is available

**B. Brand Templates Display Section** (Lines ~1276-1390)
- Shows all generated templates
- For each template displays:
  - Template name
  - Usage description (if available)
  - Template preview image (base64)
  - "Apply to Canvas" button (adds template to Express document)
  - "Download Image" button (downloads as PNG)
  - Base64 data URL input (clickable to copy)

#### Key Functions

**`handleGenerateTemplate()`** (Lines ~259-332)
- Validates brand kit and reference image are available
- Calls `generateBrandKitTemplate()` service
- Updates brand kit with new template in `layoutTemplates` array
- Converts `GeneratedTemplate` to `LayoutTemplate` format
- Handles errors and progress updates

**Template Application to Canvas** (Lines ~1318-1343)
- Uses `addOnUISdk.app.document.addImage()` to add template to Express canvas
- Converts base64 to Blob before adding

---

### 2. **Service: Mistral Image Generation** (`src/services/mistralImageGenerationService.ts`)

#### Purpose
Handles AI-powered template generation using Mistral Agents API with image generation capability.

#### Key Interfaces

```typescript
export interface GeneratedTemplate {
    name: string;
    type: 'hero' | 'card' | 'grid' | 'sidebar' | 'fullscreen' | 'magazine' | 'minimal';
    imageBase64: string;
    description: string;
    usage?: string;
}
```

#### Configuration
- **API Endpoint**: Mistral Agents API (`https://api.mistral.ai/v1/agents`)
- **Proxy Required**: Yes (CORS limitations require backend proxy)
- **Default Proxy URL**: `http://localhost:3001`
- **Environment Variable**: `MISTRAL_API_KEY`, `PROXY_URL`

#### Main Functions

**`createImageGenerationAgent()`** (Lines ~38-90)
- Creates a Mistral agent with `image_generation` tool enabled
- Returns agent ID for use in template generation
- Uses proxy endpoint: `/api/mistral/agents`
- Handles CORS errors gracefully

**`generateTemplateWithAgent()`** (Lines ~95-173)
- Starts a conversation with the agent using agent ID
- Sends prompt with brand kit information and user instructions
- Waits for image generation response
- Downloads generated image via file_id
- Uses proxy endpoint: `/api/mistral/conversations/start`

**`downloadImageFromMistral()`** (Lines ~178-218)
- Downloads generated image from Mistral using file_id
- Converts blob to base64 string
- Uses proxy endpoint: `/api/mistral/files/:fileId`

**`generateBrandKitTemplate()`** (Lines ~223-299)
- Main export function
- Parameters:
  - `brandKit`: Brand kit data
  - `referenceImageBase64`: Optional reference image
  - `customPrompt`: User's custom instructions (optional)
  - `onProgress`: Progress callback function
- Builds prompt combining:
  - Brand kit colors
  - Typography information
  - Design language
  - User custom instructions (if provided)
- Returns `GeneratedTemplate` or `null` if generation fails

#### Prompt Structure
The service builds prompts that include:
- Brand name
- Primary colors (hex codes)
- Typography families
- Design style/language
- Layout requirements (header, content, footer)
- User custom instructions (if provided)

---

### 3. **Backend Proxy Server** (`backend/` folder)

#### Purpose
Handles CORS issues when calling Mistral Agents API from the browser.

#### Files
- `server.js`: Express server implementation
- `package.json`: Dependencies (express, cors, node-fetch, dotenv)
- `README.md`: Setup and usage instructions
- `test-image-generation.js`: Test script for image generation

#### Server Configuration
- **Port**: 3001 (configurable via `PROXY_PORT` env variable)
- **CORS Origins**: 
  - `https://localhost:5241`
  - `http://localhost:5241`
  - `https://new.express.adobe.com`

#### Endpoints

**POST `/api/mistral/agents`** (Lines ~30-57)
- Creates a Mistral agent
- Proxies to `https://api.mistral.ai/v1/agents`
- Adds Authorization header with API key

**POST `/api/mistral/conversations/start`** (Lines ~60-87)
- Starts conversation with agent
- Proxies to `https://api.mistral.ai/v1/conversations`
- Used to generate images via agent

**GET `/api/mistral/files/:fileId`** (Lines ~90-162)
- Downloads generated images/files
- Tries `/content` endpoint first, falls back to regular endpoint
- Handles both JSON metadata and binary image data
- Returns image with proper Content-Type headers

**GET `/health`** (Lines ~165-167)
- Health check endpoint
- Returns status and API key configuration status

#### Environment Variables Required
```env
MISTRAL_API_KEY=your_mistral_api_key_here
PROXY_PORT=3001
```

#### Setup Steps
1. `cd backend`
2. `npm install`
3. Create `.env` file with `MISTRAL_API_KEY`
4. `npm start` (or `npm run dev` for auto-reload)

---

### 4. **PDF Integration** (`src/services/pdfService.ts`)

#### Template Section in PDF (Lines ~1218-1327)

**Section Title**: "BRAND TEMPLATES"
- Always starts on a new page
- Includes introduction text explaining template usage

**For Each Template**:
- Template name (e.g., "Template 1: [Name]")
- Usage description (if available)
- Template preview image:
  - Embedded as PNG from base64
  - Max width: full page width minus margins
  - Max height: 180px (increased for better visibility)
  - Maintains aspect ratio
  - Automatic page breaks if image doesn't fit

**Template Display**:
- Separators between multiple templates
- Proper spacing and layout
- Error handling for image embedding failures

#### Integration Point
Templates are included in PDF when:
- `brandKit.layoutTemplates` array exists and has items
- Passed to `generateBrandGuidelinesPDF()` function
- Automatically included in the generated PDF document

---

### 5. **BrandKit Model** (`src/models/BrandKit.ts`)

#### LayoutTemplate Interface (Lines ~141-154)

```typescript
export interface LayoutTemplate {
    name: string;
    type: 'hero' | 'card' | 'grid' | 'sidebar' | 'fullscreen' | 'magazine' | 'minimal';
    structure: {
        sections: Array<{
            name: string;
            position: { x: number; y: number; width: number; height: number }; // percentages
            content: 'text' | 'image' | 'logo' | 'cta' | 'navigation' | 'footer';
            recommendedColors?: string[]; // hex colors
        }>;
    };
    usage?: string;
    example?: string; // base64 preview image
}
```

#### BrandKit Extension (Line ~219)
- `layoutTemplates?: LayoutTemplate[]` - Array of generated templates

#### Conversion Logic (App.tsx Lines ~289-316)
When a `GeneratedTemplate` is returned from the service, it's converted to `LayoutTemplate` format:
- Maps `name`, `type`, `usage`, `example` directly
- Creates a default `structure` with Header, Main Content, and Footer sections
- Assigns brand kit colors to sections as `recommendedColors`

---

## Dependencies

### Frontend Dependencies
- `@swc-react/button`: For UI buttons (already in package.json)
- `@swc-react/theme`: For theming (already in package.json)
- `react`, `react-dom`: For UI components (already in package.json)
- `jspdf`: For PDF generation (already in package.json)

### Backend Dependencies (new)
- `express`: Web server framework
- `cors`: CORS middleware
- `node-fetch`: HTTP client for proxying
- `dotenv`: Environment variable management
- `nodemon`: Development auto-reload (dev dependency)

---

## Data Flow

1. **User Uploads Image**
   - Image converted to base64
   - Stored in `referenceImageBase64` state

2. **User Enters Template Prompt** (Optional)
   - Custom instructions stored in `templatePrompt` state

3. **User Clicks "Generate Template"**
   - `handleGenerateTemplate()` called
   - Validates brand kit and reference image exist
   - Calls `generateBrandKitTemplate()` service

4. **Service Processing**
   - Creates Mistral agent via backend proxy
   - Starts conversation with agent (includes brand kit info + custom prompt)
   - Agent generates image using `image_generation` tool
   - Service downloads generated image as base64
   - Returns `GeneratedTemplate` object

5. **Template Addition**
   - `GeneratedTemplate` converted to `LayoutTemplate`
   - Added to `brandKit.layoutTemplates` array
   - UI updates to show new template

6. **Template Usage**
   - User can click "Apply to Canvas" → Adds to Express document
   - User can click "Download Image" → Downloads as PNG
   - User can copy base64 data URL

7. **PDF Export**
   - When PDF is generated, templates automatically included
   - Each template shown with name, description, and preview image
   - Templates section in PDF: "BRAND TEMPLATES"

---

## Key Implementation Details

### Error Handling
- CORS errors caught and handled gracefully
- Rate limit errors (429) provide user-friendly messages
- Template generation failures don't break the app
- Progress callbacks inform user of generation status

### Backend Proxy Necessity
- Mistral Agents API doesn't support CORS
- All API calls must go through backend proxy
- Proxy handles authentication (API key in env, not exposed to frontend)

### Template Storage
- Templates stored in memory (brandKit state)
- Can be saved with brand kit via `brandKitStorageService`
- Templates persist in PDF export

### Image Format
- All templates stored as base64 PNG strings
- Converted to Blob when adding to canvas
- Embedded directly in PDF as PNG

---

## Files to Copy/Modify

### Files to Copy from Vansh's Folder:

1. **`src/services/mistralImageGenerationService.ts`**
   - Complete service file (300 lines)
   - Handles all Mistral API interactions

2. **`backend/` folder** (entire directory)
   - `server.js`: Backend proxy server
   - `package.json`: Backend dependencies
   - `README.md`: Backend setup instructions
   - `test-image-generation.js`: Optional test script

### Files to Modify:

1. **`src/ui/components/App.tsx`**
   - Import: `generateBrandKitTemplate` from mistralImageGenerationService
   - Add state: `templatePrompt`, `isGeneratingTemplate`
   - Add function: `handleGenerateTemplate()`
   - Add UI: Template generation section (~70 lines)
   - Add UI: Templates display section (~115 lines)
   - Modify: Template application to canvas logic
   - Modify: PDF export to include templates (already includes if present)

2. **`src/models/BrandKit.ts`**
   - Add: `LayoutTemplate` interface (if not present)
   - Add: `layoutTemplates?: LayoutTemplate[]` to BrandKit interface

3. **`src/services/pdfService.ts`**
   - Add: "BRAND TEMPLATES" section (lines ~1218-1327)
   - Ensure templates are included when generating PDF

4. **`package.json`** (backend folder)
   - Add backend dependencies (if creating new backend folder)

---

## Environment Setup

### Frontend `.env` (optional)
```env
PROXY_URL=http://localhost:3001
MISTRAL_API_KEY=your_key_here  # Not required if using proxy
```

### Backend `.env` (required)
```env
MISTRAL_API_KEY=your_mistral_api_key_here
PROXY_PORT=3001
```

---

## Testing

### Backend Testing
```bash
cd backend
node test-image-generation.js
```

### Frontend Testing
1. Start backend: `cd backend && npm start`
2. Start frontend: `npm start`
3. Upload an image to extract brand kit
4. Enter template prompt (optional)
5. Click "Generate Template"
6. Verify template appears in UI
7. Test "Apply to Canvas" functionality
8. Test "Download Image" functionality
9. Generate PDF and verify templates section

---

## Limitations & Considerations

1. **Backend Required**: Feature requires running backend proxy server
2. **API Rate Limits**: Mistral has rate limits on image generation (429 errors possible)
3. **CORS**: Direct API calls from browser will fail (must use proxy)
4. **Image Generation Time**: Can take 10-30 seconds depending on API response
5. **API Key Security**: Backend must securely handle API key (never expose to frontend)

---

## Integration Notes

When integrating this feature:
- Ensure backend server is running before template generation
- Handle graceful degradation if backend is unavailable
- Consider adding template caching/storage
- May want to allow multiple templates per brand kit
- Consider template editing/customization features in future

---

## Summary

The template generation feature consists of:
- **1 new service file**: `mistralImageGenerationService.ts`
- **1 backend server**: Express proxy for Mistral API
- **UI additions**: ~185 lines in App.tsx
- **PDF integration**: ~110 lines in pdfService.ts
- **Model extension**: `LayoutTemplate` interface

The feature is self-contained and can be integrated without disrupting existing functionality, as it primarily adds new UI sections and service calls.
