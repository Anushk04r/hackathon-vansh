// This interface declares all the APIs that the document sandbox runtime ( i.e. code.ts ) exposes to the UI/iframe runtime
import { BrandKit } from "./BrandKit";

export interface DocumentSandboxApi {
    /**
     * Apply brand kit to the current Adobe Express document
     */
    applyBrandKit(brandKit: BrandKit): Promise<void>;
    
    /**
     * Create a brand kit preview by adding color swatches and typography samples
     */
    createBrandKitPreview(brandKit: BrandKit): Promise<void>;
    
    /**
     * Apply a color to the currently selected elements in the document
     * @param hexColor - The color in hex format (e.g., "#FF0000")
     * @throws Error if no elements are selected
     */
    applyColor(hexColor: string): Promise<void>;
    
    /**
     * Apply typography styles to selected text elements, or create new text if nothing is selected
     * @param typography - Typography object with fontFamily, fontWeight, and fontSize
     * @returns Object with success status and message
     */
    applyTypography(typography: { fontFamily: string; fontWeight: string; fontSize?: number }): Promise<{ success: boolean; message: string }>;
    
    /**
     * Check if selected text element's color matches brand kit colors
     * @param brandKit - The brand kit to compare against
     * @returns Object with match status, detected color, and suggested brand kit color (if mismatch)
     */
    checkTextColorMatch(brandKit: BrandKit): Promise<{
        hasMatch: boolean;
        isTextElement: boolean;
        detectedColor?: string;
        suggestedColor?: string;
        colorRole?: 'primary' | 'secondary' | 'accent' | 'neutral';
    }>;
    
    /**
     * Check if selected text element's typography matches brand kit typography
     * @param brandKit - The brand kit to compare against
     * @returns Object with match status, detected font, and suggested brand kit typography (if mismatch)
     */
    checkTextTypographyMatch(brandKit: BrandKit): Promise<{
        hasMatch: boolean;
        isTextElement: boolean;
        detectedFontFamily?: string;
        suggestedTypography?: {
            fontFamily: string;
            fontWeight: string;
            fontSize?: number;
        };
        typographyRole?: 'heading' | 'subheading' | 'body' | 'caption';
    }>;
    
    /**
     * Show a color suggestion annotation on the canvas near selected text
     * @param suggestion - The suggestion details with colors and position info
     */
    showColorSuggestionOnCanvas(suggestion: {
        detectedColor: string;
        suggestedColor: string;
        colorRole: string;
    }): Promise<void>;
    
    /**
     * Remove color suggestion annotation from canvas
     */
    hideColorSuggestionOnCanvas(): Promise<void>;
}
