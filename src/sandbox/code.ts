import addOnSandboxSdk from "add-on-sdk-document-sandbox";
import { editor, colorUtils, fonts } from "express-document-sdk";
import { BrandKit, BrandColor } from "../models/BrandKit";

const { runtime } = addOnSandboxSdk.instance;

/**
 * Convert hex color to Adobe Express Color format (0-1 range)
 */
function hexToColor(hex: string): { red: number; green: number; blue: number; alpha: number } {
    hex = hex.replace('#', '');
    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }
    
    const red = parseInt(hex.substring(0, 2), 16) / 255;
    const green = parseInt(hex.substring(2, 4), 16) / 255;
    const blue = parseInt(hex.substring(4, 6), 16) / 255;
    
    return { red, green, blue, alpha: 1 };
}

/**
 * Convert Adobe Express Color format (0-1 range) to hex
 */
function colorToHex(color: { red: number; green: number; blue: number; alpha?: number }): string {
    const r = Math.round(color.red * 255).toString(16).padStart(2, '0');
    const g = Math.round(color.green * 255).toString(16).padStart(2, '0');
    const b = Math.round(color.blue * 255).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
}

/**
 * Calculate color distance using Euclidean distance in RGB space
 * Lower values mean colors are more similar
 */
function colorDistance(hex1: string, hex2: string): number {
    const color1 = hexToColor(hex1);
    const color2 = hexToColor(hex2);
    
    const rDiff = (color1.red - color2.red) * 255;
    const gDiff = (color1.green - color2.green) * 255;
    const bDiff = (color1.blue - color2.blue) * 255;
    
    return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff);
}

/**
 * Check if two colors match within a tolerance threshold
 * Threshold of 20 means colors are considered matching if distance < 20
 */
function colorsMatch(hex1: string, hex2: string, threshold: number = 20): boolean {
    return colorDistance(hex1, hex2) < threshold;
}

/**
 * Create brand kit preview with color swatches and typography samples
 */
async function createBrandKitPreview(brandKit: BrandKit): Promise<void> {
    const insertionParent = editor.context.insertionParent;
    let xPos = 50;
    let yPos = 50;
    const swatchSize = 80;
    const gap = 20;
    
    // Title
    const title = editor.createText("Brand Kit Preview");
    title.fullContent.text = "Brand Kit Preview";
    title.fullContent.applyCharacterStyles({
        fontSize: 32,
        color: { red: 0, green: 0, blue: 0, alpha: 1 },
    }, { start: 0, length: title.fullContent.text.length });
    title.translation = { x: xPos, y: yPos };
    insertionParent.children.append(title);
    yPos += 60;
    
    // Primary Colors
    if (brandKit.colors.primary.length > 0) {
        const primaryLabel = editor.createText("Primary Colors");
        primaryLabel.fullContent.text = "Primary Colors";
        primaryLabel.fullContent.applyCharacterStyles({
            fontSize: 20,
            color: { red: 0, green: 0, blue: 0, alpha: 1 },
        });
        primaryLabel.translation = { x: xPos, y: yPos };
        insertionParent.children.append(primaryLabel);
        yPos += 40;
        
        let currentX = xPos;
        for (const color of brandKit.colors.primary) {
            const swatch = editor.createRectangle();
            swatch.width = swatchSize;
            swatch.height = swatchSize;
            swatch.translation = { x: currentX, y: yPos };
            swatch.fill = editor.makeColorFill(hexToColor(color.hex));
            insertionParent.children.append(swatch);
            
            // Color label
            const label = editor.createText(color.hex);
            label.fullContent.text = color.hex;
            label.fullContent.applyCharacterStyles({
                fontSize: 12,
                color: { red: 0.5, green: 0.5, blue: 0.5, alpha: 1 },
            });
            label.translation = { x: currentX, y: yPos + swatchSize + 10 };
            insertionParent.children.append(label);
            
            currentX += swatchSize + gap;
        }
        yPos += swatchSize + 60;
    }
    
    // Secondary Colors
    if (brandKit.colors.secondary.length > 0) {
        const secondaryLabel = editor.createText("Secondary Colors");
        secondaryLabel.fullContent.text = "Secondary Colors";
        secondaryLabel.fullContent.applyCharacterStyles({
            fontSize: 20,
            color: { red: 0, green: 0, blue: 0, alpha: 1 },
        });
        secondaryLabel.translation = { x: xPos, y: yPos };
        insertionParent.children.append(secondaryLabel);
        yPos += 40;
        
        let currentX = xPos;
        for (const color of brandKit.colors.secondary) {
            const swatch = editor.createRectangle();
            swatch.width = swatchSize;
            swatch.height = swatchSize;
            swatch.translation = { x: currentX, y: yPos };
            swatch.fill = editor.makeColorFill(hexToColor(color.hex));
            insertionParent.children.append(swatch);
            
            const label = editor.createText(color.hex);
            label.fullContent.text = color.hex;
            label.fullContent.applyCharacterStyles({
                fontSize: 12,
                color: { red: 0.5, green: 0.5, blue: 0.5, alpha: 1 },
            });
            label.translation = { x: currentX, y: yPos + swatchSize + 10 };
            insertionParent.children.append(label);
            
            currentX += swatchSize + gap;
        }
        yPos += swatchSize + 60;
    }
    
    // Accent Colors
    if (brandKit.colors.accent.length > 0) {
        const accentLabel = editor.createText("Accent Colors");
        accentLabel.fullContent.text = "Accent Colors";
        accentLabel.fullContent.applyCharacterStyles({
            fontSize: 20,
            color: { red: 0, green: 0, blue: 0, alpha: 1 },
        });
        accentLabel.translation = { x: xPos, y: yPos };
        insertionParent.children.append(accentLabel);
        yPos += 40;
        
        let currentX = xPos;
        for (const color of brandKit.colors.accent) {
            const swatch = editor.createRectangle();
            swatch.width = swatchSize;
            swatch.height = swatchSize;
            swatch.translation = { x: currentX, y: yPos };
            swatch.fill = editor.makeColorFill(hexToColor(color.hex));
            insertionParent.children.append(swatch);
            
            const label = editor.createText(color.hex);
            label.fullContent.text = color.hex;
            label.fullContent.applyCharacterStyles({
                fontSize: 12,
                color: { red: 0.5, green: 0.5, blue: 0.5, alpha: 1 },
            });
            label.translation = { x: currentX, y: yPos + swatchSize + 10 };
            insertionParent.children.append(label);
            
            currentX += swatchSize + gap;
        }
        yPos += swatchSize + 60;
    }
    
    // Typography Samples
    if (brandKit.typography.length > 0) {
        const typoLabel = editor.createText("Typography");
        typoLabel.fullContent.text = "Typography";
        typoLabel.fullContent.applyCharacterStyles({
            fontSize: 20,
            color: { red: 0, green: 0, blue: 0, alpha: 1 },
        });
        typoLabel.translation = { x: xPos, y: yPos };
        insertionParent.children.append(typoLabel);
        yPos += 40;
        
        for (const typo of brandKit.typography) {
            const sampleText = editor.createText(`${typo.role.charAt(0).toUpperCase() + typo.role.slice(1)}: The quick brown fox jumps over the lazy dog`);
            sampleText.fullContent.text = `${typo.role.charAt(0).toUpperCase() + typo.role.slice(1)}: The quick brown fox jumps over the lazy dog`;
            sampleText.fullContent.applyCharacterStyles({
                fontSize: typo.fontSize || 16,
                color: { red: 0, green: 0, blue: 0, alpha: 1 },
            });
            sampleText.translation = { x: xPos, y: yPos };
            insertionParent.children.append(sampleText);
            yPos += 40;
        }
    }
}

/**
 * Apply brand kit to document (for future use - creating brand assets in Express)
 * Note: Adobe Express doesn't have a direct "Brand Kit" API, so we create visual previews
 */
async function applyBrandKit(brandKit: BrandKit): Promise<void> {
    // For MVP, we'll create a brand kit preview
    // In production, this could integrate with Express Brand Kit APIs when available
    await createBrandKitPreview(brandKit);
}

/**
 * Apply a color to the currently selected elements in the document
 * @param hexColor - The color in hex format (e.g., "#FF0000")
 * @throws Error if no elements are selected
 */
async function applyColor(hexColor: string): Promise<void> {
    const selection = editor.context.selection;
    
    // Check if anything is selected
    if (selection.length === 0) {
        throw new Error("Please select an element (shape or text) on the canvas to apply the color.");
    }
    
    const color = hexToColor(hexColor);
    const colorFill = editor.makeColorFill(color);
    
    // Apply color to each selected element
    for (const node of selection) {
        // Check if node is a FillableNode (shapes like rectangles, ellipses, paths)
        if ('fill' in node && typeof (node as any).fill !== 'undefined') {
            try {
                (node as any).fill = colorFill;
            } catch (e) {
                // Some nodes might not support fill, continue to next
                console.warn(`Could not apply fill to node type: ${node.type}`, e);
            }
        }
        
        // Check if node is a TextNode
        if ('fullContent' in node && typeof (node as any).fullContent !== 'undefined') {
            try {
                const textNode = node as any;
                const textLength = textNode.fullContent.text.length;
                if (textLength > 0) {
                    textNode.fullContent.applyCharacterStyles(
                        { color },
                        { start: 0, length: textLength }
                    );
                }
            } catch (e) {
                console.warn(`Could not apply color to text node: ${node.type}`, e);
            }
        }
        
        // Check if node is a SolidColorShapeNode (has direct color property)
        if ('color' in node && typeof (node as any).color !== 'undefined') {
            try {
                (node as any).color = color;
            } catch (e) {
                console.warn(`Could not apply color to solid color shape: ${node.type}`, e);
            }
        }
    }
}

/**
 * Convert font family name and weight to PostScript name
 * Common patterns: "Source Sans 3" + "bold" -> "SourceSans3-Bold"
 */
function fontFamilyToPostScriptName(fontFamily: string, fontWeight: string): string {
    // Remove spaces and special characters, capitalize words
    const cleanFamily = fontFamily
        .replace(/\s+/g, '')
        .replace(/[^a-zA-Z0-9]/g, '');
    
    // Map weight to PostScript suffix
    const weightMap: { [key: string]: string } = {
        'light': 'Light',
        'regular': 'Regular',
        'medium': 'Medium',
        'bold': 'Bold',
        'black': 'Black'
    };
    
    const weightSuffix = weightMap[fontWeight.toLowerCase()] || 'Regular';
    
    return `${cleanFamily}-${weightSuffix}`;
}

/**
 * Apply typography styles to selected text elements, or create new text if nothing is selected
 * @param typography - Typography object with fontFamily, fontWeight, and fontSize
 */
async function applyTypography(typography: { fontFamily: string; fontWeight: string; fontSize?: number }): Promise<{ success: boolean; message: string }> {
    const selection = editor.context.selection;
    
    // Filter to get only text nodes
    const textNodes = selection.filter(node => {
        return node.type === "Text" || ('fullContent' in node && typeof (node as any).fullContent !== 'undefined');
    });
    
    // If no text selected, create a new text box
    if (textNodes.length === 0) {
        // Create new text with sample content
        const newText = editor.createText("Sample Text");
        const insertionParent = editor.context.insertionParent;
        
        // Position it at a default position (top-left area)
        // Use translation instead of setPositionInParent to avoid width/height issues
        newText.translation = { x: 100, y: 100 };
        
        insertionParent.children.append(newText);
        
        // Apply typography to the new text
        await applyTypographyToTextNode(newText as any, typography);
        
        return { 
            success: true, 
            message: "Created new text box with applied typography" 
        };
    }
    
    // Apply typography to all selected text nodes
    let appliedCount = 0;
    let fontNotFound = false;
    
    for (const textNode of textNodes) {
        try {
            const result = await applyTypographyToTextNode(textNode as any, typography);
            if (result.success) {
                appliedCount++;
            }
            if (result.fontNotFound) {
                fontNotFound = true;
            }
        } catch (e) {
            console.warn(`Could not apply typography to text node: ${textNode.type}`, e);
        }
    }
    
    if (appliedCount === 0) {
        return { 
            success: false, 
            message: "Failed to apply typography to selected text elements" 
        };
    }
    
    let message = `Applied typography to ${appliedCount} text element(s)`;
    if (fontNotFound) {
        message += " (font not found, used fallback font)";
    }
    
    return { success: true, message };
}

/**
 * Helper function to apply typography to a single text node
 */
async function applyTypographyToTextNode(
    textNode: any, 
    typography: { fontFamily: string; fontWeight: string; fontSize?: number }
): Promise<{ success: boolean; fontNotFound: boolean }> {
    const contentModel = textNode.fullContent;
    const textLength = contentModel.text.length;
    
    if (textLength === 0) {
        return { success: false, fontNotFound: false };
    }
    
    // Try to get the font by PostScript name
    const postScriptName = fontFamilyToPostScriptName(typography.fontFamily, typography.fontWeight);
    let font = await fonts.fromPostscriptName(postScriptName);
    let fontNotFound = false;
    
    // Fallback to common font if not found
    if (!font) {
        fontNotFound = true;
        // Try common fallback fonts
        const fallbackFonts = [
            "SourceSans3-Regular",
            "SourceSans3-Bold",
            "SourceSansPro-Regular",
            "ArialMT"
        ];
        
        for (const fallbackName of fallbackFonts) {
            font = await fonts.fromPostscriptName(fallbackName);
            if (font) {
                break;
            }
        }
        
        // If still no font, try regular weight of the same family
        if (!font) {
            const regularPostScript = fontFamilyToPostScriptName(typography.fontFamily, "regular");
            font = await fonts.fromPostscriptName(regularPostScript);
        }
    }
    
    // Prepare styles object
    const styles: any = {};
    
    if (font) {
        styles.font = font;
    }
    
    if (typography.fontSize) {
        styles.fontSize = typography.fontSize;
    }
    
    // Apply styles using queueAsyncEdit since font loading is async
    await editor.queueAsyncEdit(() => {
        contentModel.applyCharacterStyles(
            styles,
            { start: 0, length: textLength }
        );
    });
    
    return { success: true, fontNotFound };
}

/**
 * Check if selected text element's color matches brand kit colors
 * @param brandKit - The brand kit to compare against
 * @returns Object with match status, detected color, and suggested brand kit color (if mismatch)
 */
async function checkTextColorMatch(brandKit: BrandKit): Promise<{
    hasMatch: boolean;
    isTextElement: boolean;
    detectedColor?: string;
    suggestedColor?: string;
    colorRole?: 'primary' | 'secondary' | 'accent' | 'neutral';
}> {
    const selection = editor.context.selection;
    
    // Check if anything is selected
    if (selection.length === 0) {
        console.log("🔍 checkTextColorMatch: No selection");
        return { hasMatch: false, isTextElement: false };
    }
    
    // Get the first selected element (most common case)
    const selectedNode = selection[0];
    
    console.log("🔍 checkTextColorMatch: Selected node type:", selectedNode.type);
    
    // Check if it's a text node
    const isTextNode = selectedNode.type === "Text" || ('fullContent' in selectedNode && typeof (selectedNode as any).fullContent !== 'undefined');
    
    if (!isTextNode) {
        console.log("🔍 checkTextColorMatch: Not a text node, type:", selectedNode.type);
        return { hasMatch: false, isTextElement: false };
    }
    
    try {
        const textNode = selectedNode as any;
        const contentModel = textNode.fullContent;
        
        // Get text length
        const textLength = contentModel.text.length;
        if (textLength === 0) {
            return { hasMatch: false, isTextElement: true };
        }
        
        // Try to get color from character styles - Multiple methods to extract color
        let detectedColor: { red: number; green: number; blue: number; alpha: number } | null = null;
        
        // Method 0: Try getCharacterStyleAt first - this is the most reliable Adobe Express API method
        console.log("🔍 Checking for getCharacterStyleAt:", {
            exists: 'getCharacterStyleAt' in contentModel,
            type: typeof (contentModel as any).getCharacterStyleAt,
            isFunction: typeof (contentModel as any).getCharacterStyleAt === 'function'
        });
        
        // Try calling getCharacterStyleAt even if typeof check fails (might be a getter)
        try {
            if ('getCharacterStyleAt' in contentModel || typeof (contentModel as any).getCharacterStyleAt === 'function') {
                console.log("🔍 Attempting getCharacterStyleAt(0)...");
                const charStyle = (contentModel as any).getCharacterStyleAt(0);
                console.log("🔍 getCharacterStyleAt result:", charStyle);
                if (charStyle) {
                    console.log("🔍 getCharacterStyleAt style keys:", Object.keys(charStyle));
                    if (charStyle.color) {
                        detectedColor = charStyle.color;
                        console.log("✅ Color found via getCharacterStyleAt:", detectedColor);
                    } else {
                        // Check for alternative color properties
                        if (charStyle.fill) {
                            console.log("🔍 Found 'fill' property:", charStyle.fill);
                        }
                        if (charStyle.fillColor) {
                            console.log("🔍 Found 'fillColor' property:", charStyle.fillColor);
                        }
                    }
                }
            }
        } catch (e) {
            console.log("❌ Error using getCharacterStyleAt:", e);
        }
        
        // Debug: Log available properties to understand structure (only if color not found yet)
        if (!detectedColor) {
            // Try to get all properties including non-enumerable ones
            const allContentModelProps: string[] = [];
            for (const prop in contentModel) {
                allContentModelProps.push(prop);
            }
            
            console.log("🔍 Text node structure:", {
                hasFullContent: !!textNode.fullContent,
                contentModelKeys: Object.keys(contentModel || {}),
                allContentModelProps: allContentModelProps,
                hasCharacterStyleRanges: !!(contentModel.characterStyleRanges),
                characterStyleRangesLength: contentModel.characterStyleRanges?.length || 0,
                hasCharacterStyleRuns: !!((contentModel as any).characterStyleRuns),
                characterStyleRunsLength: (contentModel as any).characterStyleRuns?.length || 0,
                hasCharacterStyle: !!contentModel.characterStyle,
                characterStyleKeys: contentModel.characterStyle ? Object.keys(contentModel.characterStyle) : [],
                textNodeKeys: Object.keys(textNode || {}).slice(0, 20),
                textNodeType: typeof textNode,
                textLength: textLength,
                contentModelType: typeof contentModel,
                hasGetCharacterStyleAt: typeof (contentModel as any).getCharacterStyleAt === 'function',
                // Try to access contentModel.text to see if it has style info
                textValue: contentModel.text
            });
            
            // Also check if textNode has style directly
            console.log("🔍 Text node direct properties:", {
                hasStyle: 'style' in textNode,
                styleType: typeof (textNode as any).style,
                styleKeys: (textNode as any).style ? Object.keys((textNode as any).style) : []
            });
        }
        
        // Method 1: Try to get color from character style ranges (new API from 2024-09-30)
        try {
            if (contentModel.characterStyleRanges && contentModel.characterStyleRanges.length > 0) {
                console.log("🔍 Found characterStyleRanges, count:", contentModel.characterStyleRanges.length);
                // Check all style ranges and use the first one with a color
                for (let i = 0; i < contentModel.characterStyleRanges.length; i++) {
                    const range = contentModel.characterStyleRanges[i];
                    console.log(`🔍 Style range[${i}]:`, {
                        rangeType: typeof range,
                        rangeKeys: Object.keys(range || {}),
                        hasStyle: 'style' in range,
                        hasColor: 'color' in range,
                        styleValue: (range as any).style,
                        colorValue: (range as any).color,
                        fullRangeObject: range
                    });
                    
                    // Try different ways to access color
                    if ((range as any).style && (range as any).style.color) {
                        detectedColor = (range as any).style.color;
                        console.log("✅ Color found via range.style.color:", detectedColor);
                        break;
                    }
                    
                    // Try color directly on range
                    if ((range as any).color) {
                        detectedColor = (range as any).color;
                        console.log("✅ Color found directly on range:", detectedColor);
                        break;
                    }
                    
                    // Try accessing through different property paths
                    if ((range as any).characterStyles) {
                        const charStyles = (range as any).characterStyles;
                        if (charStyles.color) {
                            detectedColor = charStyles.color;
                            console.log("✅ Color found via range.characterStyles.color:", detectedColor);
                            break;
                        }
                    }
                }
            } else {
                console.log("⚠️ characterStyleRanges is empty or doesn't exist");
            }
        } catch (e) {
            console.log("❌ Error accessing characterStyleRanges:", e);
        }
        
        // Method 2: Try to get color from default character style
        if (!detectedColor) {
            try {
                if (contentModel.characterStyle && contentModel.characterStyle.color) {
                    detectedColor = contentModel.characterStyle.color;
                }
            } catch (e) {
                console.debug("Error accessing characterStyle:", e);
            }
        }
        
        // Method 3: Already tried above, skip here
        
        // Method 5: Fallback - try characterStyleRuns (old API name, might still work)
        if (!detectedColor) {
            try {
                // Try old API name as fallback
                if ((contentModel as any).characterStyleRuns) {
                    console.log("🔍 Trying old characterStyleRuns API...");
                    for (const run of (contentModel as any).characterStyleRuns) {
                        if (run && run.style && run.style.color) {
                            detectedColor = run.style.color;
                            console.log("✅ Color found via old characterStyleRuns:", detectedColor);
                            break;
                        }
                    }
                }
            } catch (e) {
                console.log("❌ Error accessing characterStyleRuns:", e);
            }
        }
        
        // Method 4: Try to access style through the text node directly
        if (!detectedColor && textNode.style) {
            try {
                if ((textNode.style as any).color) {
                    detectedColor = (textNode.style as any).color;
                }
            } catch (e) {
                console.debug("Error accessing textNode.style:", e);
            }
        }
        
        // If still no color detected, log detailed info for debugging
        if (!detectedColor) {
            console.log("⚠️ Could not detect color from text node. Detailed structure:", {
                hasCharacterStyleRanges: !!contentModel.characterStyleRanges,
                characterStyleRangesLength: contentModel.characterStyleRanges?.length || 0,
                firstRangeStructure: contentModel.characterStyleRanges?.[0] ? {
                    hasStyle: !!(contentModel.characterStyleRanges[0].style),
                    styleKeys: contentModel.characterStyleRanges[0].style ? Object.keys(contentModel.characterStyleRanges[0].style) : [],
                    rangeKeys: Object.keys(contentModel.characterStyleRanges[0] || {})
                } : null,
                hasCharacterStyleRuns: !!((contentModel as any).characterStyleRuns),
                characterStyleRunsLength: (contentModel as any).characterStyleRuns?.length || 0,
                hasCharacterStyle: !!contentModel.characterStyle,
                characterStyleStructure: contentModel.characterStyle || null,
                nodeType: textNode.type,
                textLength: textLength,
                hasGetCharacterStyleAt: typeof contentModel.getCharacterStyleAt === 'function'
            });
            
            // Try one more thing - check if color is on the textNode itself
            if (!detectedColor && (textNode as any).style) {
                console.log("🔍 Checking textNode.style:", (textNode as any).style);
            }
            
            return { hasMatch: false, isTextElement: true };
        }
        
        // Convert detected color to hex
        const detectedHex = colorToHex(detectedColor);
        
        // Collect all brand kit colors with their roles
        const brandColors: Array<{ hex: string; role: 'primary' | 'secondary' | 'accent' | 'neutral' }> = [];
        
        if (brandKit.colors.primary) {
            brandKit.colors.primary.forEach(color => {
                brandColors.push({ hex: color.hex, role: 'primary' });
            });
        }
        if (brandKit.colors.secondary) {
            brandKit.colors.secondary.forEach(color => {
                brandColors.push({ hex: color.hex, role: 'secondary' });
            });
        }
        if (brandKit.colors.accent) {
            brandKit.colors.accent.forEach(color => {
                brandColors.push({ hex: color.hex, role: 'accent' });
            });
        }
        if (brandKit.colors.neutral) {
            brandKit.colors.neutral.forEach(color => {
                brandColors.push({ hex: color.hex, role: 'neutral' });
            });
        }
        
        // Check if detected color matches any brand kit color
        for (const brandColor of brandColors) {
            if (colorsMatch(detectedHex, brandColor.hex, 20)) {
                return {
                    hasMatch: true,
                    isTextElement: true,
                    detectedColor: detectedHex,
                    suggestedColor: brandColor.hex,
                    colorRole: brandColor.role
                };
            }
        }
        
        // No match found - suggest primary color (preferred) or first available color
        let suggestedColor = brandKit.colors.primary && brandKit.colors.primary.length > 0 
            ? brandKit.colors.primary[0].hex
            : (brandColors.length > 0 ? brandColors[0].hex : undefined);
        
        const suggestedRole: 'primary' | 'secondary' | 'accent' | 'neutral' | undefined = 
            brandKit.colors.primary && brandKit.colors.primary.length > 0
                ? 'primary'
                : (brandColors.length > 0 ? brandColors[0].role : undefined);
        
        return {
            hasMatch: false,
            isTextElement: true,
            detectedColor: detectedHex,
            suggestedColor: suggestedColor,
            colorRole: suggestedRole
        };
        
    } catch (error) {
        console.error("Error checking text color match:", error);
        return { hasMatch: false, isTextElement: true };
    }
}

/**
 * Check if selected text element's typography matches brand kit typography
 * @param brandKit - The brand kit to compare against
 * @returns Object with match status, detected font, and suggested brand kit typography (if mismatch)
 */
async function checkTextTypographyMatch(brandKit: BrandKit): Promise<{
    hasMatch: boolean;
    isTextElement: boolean;
    detectedFontFamily?: string;
    suggestedTypography?: {
        fontFamily: string;
        fontWeight: string;
        fontSize?: number;
    };
    typographyRole?: 'heading' | 'subheading' | 'body' | 'caption';
}> {
    const selection = editor.context.selection;
    
    // Check if anything is selected
    if (selection.length === 0) {
        return { hasMatch: false, isTextElement: false };
    }
    
    // Get the first selected element
    const selectedNode = selection[0];
    
    // Check if it's a text node
    const isTextNode = selectedNode.type === "Text" || ('fullContent' in selectedNode && typeof (selectedNode as any).fullContent !== 'undefined');
    
    if (!isTextNode) {
        return { hasMatch: false, isTextElement: false };
    }
    
    try {
        const textNode = selectedNode as any;
        const contentModel = textNode.fullContent;
        
        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 checkTextTypographyMatch: Selected node type:", selectedNode.type);
        
        // Get text length
        const textLength = contentModel.text.length;
        if (textLength === 0) {
            console.log("[Add-on: Auto Brand Kit Rebuilder] ⚠️ Text node is empty");
            return { hasMatch: false, isTextElement: true };
        }
        
        // Debug: Log content model structure
        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Content model keys:", Object.keys(contentModel));
        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 characterStyleRanges exists:", !!contentModel.characterStyleRanges);
        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 characterStyleRanges length:", contentModel.characterStyleRanges?.length || 0);
        
        // Try to get font family from character style ranges
        let detectedFont: any = null;
        let detectedFontFamily: string | undefined = undefined;
        
        try {
            if (contentModel.characterStyleRanges && contentModel.characterStyleRanges.length > 0) {
                console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Checking characterStyleRanges for font...");
                for (let i = 0; i < contentModel.characterStyleRanges.length; i++) {
                    const range = contentModel.characterStyleRanges[i];
                    const rangeObj = range as any;
                    
                    console.log(`[Add-on: Auto Brand Kit Rebuilder] 🔤 Range ${i} keys:`, Object.keys(rangeObj));
                    console.log(`[Add-on: Auto Brand Kit Rebuilder] 🔤 Range ${i} has font:`, !!rangeObj.font);
                    
                    // CharacterStylesRange extends CharacterStyles, which has font property directly
                    if (rangeObj.font) {
                        detectedFont = rangeObj.font;
                        console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Font found directly on range:", detectedFont);
                        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Font object type:", typeof detectedFont);
                        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Font object keys:", Object.keys(detectedFont || {}));
                        break;
                    }
                }
            } else {
                console.log("[Add-on: Auto Brand Kit Rebuilder] ⚠️ No characterStyleRanges or empty");
            }
        } catch (e) {
            console.log("[Add-on: Auto Brand Kit Rebuilder] ❌ Error accessing font from characterStyleRanges:", e);
        }
        
        // Try alternative methods to get font
        if (!detectedFont) {
            console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Trying alternative font detection methods...");
            
            // Try accessing font directly on contentModel
            if ((contentModel as any).font) {
                detectedFont = (contentModel as any).font;
                console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Font found on contentModel:", detectedFont);
            }
            
            // Try accessing through textNode directly
            if (!detectedFont && (textNode as any).font) {
                detectedFont = (textNode as any).font;
                console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Font found on textNode:", detectedFont);
            }
            
            // Try accessing through style property
            if (!detectedFont && (textNode as any).style && (textNode as any).style.font) {
                detectedFont = (textNode as any).style.font;
                console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Font found on textNode.style:", detectedFont);
            }
        }
        
        // Extract font family name from font object
        // BaseFont has: postscriptName, family, style properties
        if (detectedFont) {
            console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Detected font object:", detectedFont);
            console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Font object type:", typeof detectedFont);
            
            try {
                // BaseFont interface has .family property
                if ((detectedFont as any).family) {
                    detectedFontFamily = (detectedFont as any).family;
                    console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Font family from .family:", detectedFontFamily);
                    console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Font postscriptName:", (detectedFont as any).postscriptName);
                    console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Font style:", (detectedFont as any).style);
                } else if ((detectedFont as any).postscriptName) {
                    // Fallback: extract from PostScript name if family not available
                    const postScriptName = (detectedFont as any).postscriptName;
                    console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 PostScript name:", postScriptName);
                    // Try to extract family name (basic approach - remove weight suffixes)
                    detectedFontFamily = postScriptName
                        .replace(/-Regular|-Bold|-Light|-Medium|-Black|-Italic/gi, '')
                        .replace(/([A-Z])/g, ' $1')
                        .trim();
                    console.log("[Add-on: Auto Brand Kit Rebuilder] ✅ Extracted font family from PostScript name:", detectedFontFamily);
                }
            } catch (e) {
                console.log("[Add-on: Auto Brand Kit Rebuilder] ❌ Error accessing font properties:", e);
            }
        }
        
        // If no font detected, can't compare
        if (!detectedFontFamily) {
            console.log("[Add-on: Auto Brand Kit Rebuilder] ⚠️ Could not detect font family. Font object was:", detectedFont);
            return { hasMatch: false, isTextElement: true };
        }
        
        console.log("[Add-on: Auto Brand Kit Rebuilder] 🔤 Final detected font family:", detectedFontFamily);
        
        // Normalize font family for comparison (case-insensitive, remove spaces)
        const normalizeFontFamily = (font: string) => {
            return font.toLowerCase().replace(/\s+/g, '').replace(/-/g, '');
        };
        
        const normalizedDetected = normalizeFontFamily(detectedFontFamily);
        
        // Check if detected font matches any brand kit typography (especially heading)
        if (brandKit.typography && brandKit.typography.length > 0) {
            // Prioritize heading typography for suggestions
            const headingTypo = brandKit.typography.find(t => t.role === 'heading');
            
            // Check all typography for matches
            for (const typo of brandKit.typography) {
                const normalizedBrand = normalizeFontFamily(typo.fontFamily);
                if (normalizedDetected.includes(normalizedBrand) || normalizedBrand.includes(normalizedDetected)) {
                    // Found a match
                    return {
                        hasMatch: true,
                        isTextElement: true,
                        detectedFontFamily: detectedFontFamily,
                        suggestedTypography: {
                            fontFamily: typo.fontFamily,
                            fontWeight: typo.fontWeight,
                            fontSize: typo.fontSize
                        },
                        typographyRole: typo.role
                    };
                }
            }
            
            // No match found - suggest heading typography (preferred) or first available
            const suggestedTypo = headingTypo || brandKit.typography[0];
            if (suggestedTypo) {
                return {
                    hasMatch: false,
                    isTextElement: true,
                    detectedFontFamily: detectedFontFamily,
                    suggestedTypography: {
                        fontFamily: suggestedTypo.fontFamily,
                        fontWeight: suggestedTypo.fontWeight,
                        fontSize: suggestedTypo.fontSize
                    },
                    typographyRole: suggestedTypo.role
                };
            }
        }
        
        return { hasMatch: false, isTextElement: true };
        
    } catch (error) {
        console.error("Error checking text typography match:", error);
        return { hasMatch: false, isTextElement: true };
    }
}

// Store reference to suggestion annotation for cleanup
let suggestionAnnotation: any = null;

/**
 * Show a color suggestion annotation on the canvas near selected text
 */
async function showColorSuggestionOnCanvas(suggestion: {
    detectedColor: string;
    suggestedColor: string;
    colorRole: string;
}): Promise<void> {
    // Remove existing annotation if any
    await hideColorSuggestionOnCanvas();
    
    const selection = editor.context.selection;
    if (selection.length === 0) {
        return;
    }
    
    const selectedNode = selection[0];
    
    // Get node position (translation gives top-left corner)
    const nodeX = (selectedNode as any).translation?.x || 100;
    const nodeY = (selectedNode as any).translation?.y || 100;
    const nodeWidth = (selectedNode as any).width || 200;
    const nodeHeight = (selectedNode as any).height || 50;
    
    // Create a callout annotation above the text node
    const insertionParent = editor.context.insertionParent;
    
    // Position annotation above the text (adjust y offset)
    const annotationX = nodeX;
    const annotationY = Math.max(10, nodeY - 90); // Position above the text, but not too high
    
    // Create a rounded rectangle for the suggestion box
    const suggestionBox = editor.createRectangle();
    suggestionBox.width = Math.max(300, nodeWidth);
    suggestionBox.height = 70;
    suggestionBox.translation = { x: annotationX, y: annotationY };
    // Note: cornerRadius might not be available, using regular rectangle
    // suggestionBox.cornerRadius = 8;
    
    // Yellow background (warning/suggestion color)
    const yellowColor = colorUtils.fromRGB(1, 0.95, 0.8); // Light yellow
    suggestionBox.fill = editor.makeColorFill(yellowColor);
    
    // Add border
    const borderColor = colorUtils.fromRGB(1, 0.76, 0.03); // Gold/yellow border
    suggestionBox.stroke = editor.makeStroke({
        color: borderColor,
        width: 2
    });
    
    insertionParent.children.append(suggestionBox);
    
    // Add text inside the box
    const suggestionText = editor.createText("💡 Use brand color?");
    suggestionText.fullContent.text = "💡 Use brand color?";
    suggestionText.fullContent.applyCharacterStyles({
        fontSize: 12,
        color: colorUtils.fromRGB(0.52, 0.39, 0.02) // Dark yellow/brown text
        // Note: fontWeight not directly supported in applyCharacterStyles
    }, { start: 0, length: suggestionText.fullContent.text.length });
    suggestionText.translation = { x: annotationX + 10, y: annotationY + 10 };
    // Note: Text width is auto-sized, cannot set directly
    insertionParent.children.append(suggestionText);
    
    // Add color swatches
    const swatchSize = 20;
    const swatchY = annotationY + 35;
    
    // Current color swatch
    const currentSwatch = editor.createRectangle();
    currentSwatch.width = swatchSize;
    currentSwatch.height = swatchSize;
    currentSwatch.translation = { x: annotationX + 10, y: swatchY };
    currentSwatch.fill = editor.makeColorFill(hexToColor(suggestion.detectedColor));
    currentSwatch.stroke = editor.makeStroke({
        color: colorUtils.fromRGB(0.8, 0.8, 0.8),
        width: 1
    });
    insertionParent.children.append(currentSwatch);
    
    // Arrow indicator
    const arrowText = editor.createText("→");
    arrowText.fullContent.text = "→";
    arrowText.fullContent.applyCharacterStyles({
        fontSize: 16,
        color: colorUtils.fromRGB(0.4, 0.4, 0.4)
    }, { start: 0, length: 1 });
    arrowText.translation = { x: annotationX + 40, y: swatchY + 2 };
    insertionParent.children.append(arrowText);
    
    // Suggested color swatch
    const suggestedSwatch = editor.createRectangle();
    suggestedSwatch.width = swatchSize;
    suggestedSwatch.height = swatchSize;
    suggestedSwatch.translation = { x: annotationX + 70, y: swatchY };
    suggestedSwatch.fill = editor.makeColorFill(hexToColor(suggestion.suggestedColor));
    suggestedSwatch.stroke = editor.makeStroke({
        color: colorUtils.fromRGB(0.8, 0.8, 0.8),
        width: 1
    });
    insertionParent.children.append(suggestedSwatch);
    
    // Store reference for cleanup
    suggestionAnnotation = {
        box: suggestionBox,
        text: suggestionText,
        currentSwatch: currentSwatch,
        arrow: arrowText,
        suggestedSwatch: suggestedSwatch
    };
}

/**
 * Remove color suggestion annotation from canvas
 */
async function hideColorSuggestionOnCanvas(): Promise<void> {
    if (!suggestionAnnotation) {
        return;
    }
    
    try {
        // Remove all annotation elements
        if (suggestionAnnotation.box && suggestionAnnotation.box.parent) {
            suggestionAnnotation.box.parent.children.remove(suggestionAnnotation.box);
        }
        if (suggestionAnnotation.text && suggestionAnnotation.text.parent) {
            suggestionAnnotation.text.parent.children.remove(suggestionAnnotation.text);
        }
        if (suggestionAnnotation.currentSwatch && suggestionAnnotation.currentSwatch.parent) {
            suggestionAnnotation.currentSwatch.parent.children.remove(suggestionAnnotation.currentSwatch);
        }
        if (suggestionAnnotation.arrow && suggestionAnnotation.arrow.parent) {
            suggestionAnnotation.arrow.parent.children.remove(suggestionAnnotation.arrow);
        }
        if (suggestionAnnotation.suggestedSwatch && suggestionAnnotation.suggestedSwatch.parent) {
            suggestionAnnotation.suggestedSwatch.parent.children.remove(suggestionAnnotation.suggestedSwatch);
        }
    } catch (error) {
        console.warn("Error removing suggestion annotation:", error);
    }
    
    suggestionAnnotation = null;
}

function start() {
    runtime.exposeApi({
        applyBrandKit,
        createBrandKitPreview,
        applyColor,
        applyTypography,
        checkTextColorMatch,
        checkTextTypographyMatch,
        showColorSuggestionOnCanvas,
        hideColorSuggestionOnCanvas,
    });
}

start();
