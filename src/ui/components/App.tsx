// To support: system="express" scale="medium" color="light"
// import these spectrum web components modules:
import "@spectrum-web-components/theme/express/scale-medium.js";
import "@spectrum-web-components/theme/express/theme-light.js";

// To learn more about using "swc-react" visit:
// https://opensource.adobe.com/spectrum-web-components/using-swc-react/
import { Button } from "@swc-react/button";
import { Theme } from "@swc-react/theme";
import React, { useState, useEffect, useRef } from "react";
import { DocumentSandboxApi } from "../../models/DocumentSandboxApi";
import { BrandKit } from "../../models/BrandKit";
import { FileUpload } from "./FileUpload";
import { extractBrandKitFromImage, checkMistralAPI } from "../../services/mistralService";
import { transformToBrandKit } from "../../services/brandKitService";
import { generateBrandGuidelinesPDF } from "../../services/pdfService";
import { generateBrandKitTemplate } from "../../services/mistralImageGenerationService";
import { getSavedBrandKits, saveBrandKit, deleteSavedBrandKit, SavedBrandKit } from "../../services/brandKitStorageService";
import "./App.css";

import { AddOnSDKAPI } from "https://new.express.adobe.com/static/add-on-sdk/sdk.js";

type ProcessingState = "idle" | "uploading" | "analyzing" | "ready" | "applying" | "error" | "exporting";
type ExportFormat = "pdf" | "json" | "zip";

const App = ({ addOnUISdk, sandboxProxy }: { addOnUISdk: AddOnSDKAPI; sandboxProxy: DocumentSandboxApi }) => {
    const [state, setState] = useState<ProcessingState>("idle");
    const [error, setError] = useState<string | null>(null);
    const [brandKit, setBrandKit] = useState<BrandKit | null>(null);
    const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
    const [apiStatus, setApiStatus] = useState<{ checked: boolean; working: boolean; message?: string }>({ checked: false, working: false });
    const [showCommunicationStyle, setShowCommunicationStyle] = useState<boolean>(false);
    const [showExportPanel, setShowExportPanel] = useState<boolean>(false);
    const [pdfDownloadLink, setPdfDownloadLink] = useState<string | null>(null);
    const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
    const [showSavedKitsModal, setShowSavedKitsModal] = useState<boolean>(false);
    const [savedBrandKits, setSavedBrandKits] = useState<SavedBrandKit[]>([]);
    const [isLoadingSavedKit, setIsLoadingSavedKit] = useState<boolean>(false);
    const [isViewingSavedKit, setIsViewingSavedKit] = useState<boolean>(false);
    const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
    const [saveKitName, setSaveKitName] = useState<string>("");
    const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
    const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState<string | null>(null);
    const [showSourceImageModal, setShowSourceImageModal] = useState<boolean>(false);
    const [showColorsDetail, setShowColorsDetail] = useState<boolean>(false);
    const [showTypographyDetail, setShowTypographyDetail] = useState<boolean>(false);
    const [colorApplyError, setColorApplyError] = useState<string | null>(null);
    const [typographyApplyMessage, setTypographyApplyMessage] = useState<string | null>(null);

    // Template generation state
    const [templatePrompt, setTemplatePrompt] = useState<string>("");
    const [isGeneratingTemplate, setIsGeneratingTemplate] = useState<boolean>(false);
    const [showTemplateGeneration, setShowTemplateGeneration] = useState<boolean>(false);
    const [templateProgress, setTemplateProgress] = useState<string>("");
    const [referenceImageBase64, setReferenceImageBase64] = useState<string | null>(null);

    // Color suggestion state
    const [colorSuggestion, setColorSuggestion] = useState<{
        show: boolean;
        detectedColor: string;
        suggestedColor: string;
        colorRole: 'primary' | 'secondary' | 'accent' | 'neutral';
    } | null>(null);

    // Typography suggestion state
    const [typographySuggestion, setTypographySuggestion] = useState<{
        show: boolean;
        detectedFontFamily: string;
        suggestedTypography: {
            fontFamily: string;
            fontWeight: string;
            fontSize?: number;
        };
        typographyRole: 'heading' | 'subheading' | 'body' | 'caption';
    } | null>(null);

    // Track dismissed suggestions - using ref to avoid stale closure issues
    const dismissedSuggestionKeyRef = useRef<string | null>(null);
    const dismissedTypographyKeyRef = useRef<string | null>(null);

    // PDF selection state
    const [selectedForPDF, setSelectedForPDF] = useState<{
        colors: string[]; // Array of hex colors
        typography: number[]; // Array of typography indices
        spacing: boolean;
        contrastRules: boolean;
        communicationStyle: boolean;
        tone: boolean;
    }>({
        colors: [],
        typography: [],
        spacing: true,
        contrastRules: true,
        communicationStyle: false,
        tone: true,
    });


    // Check API status on mount
    useEffect(() => {
        checkMistralAPI().then((result) => {
            setApiStatus({
                checked: true,
                working: result.success,
                message: result.error || (result.availableModels.length > 0
                    ? `Available models: ${result.availableModels.join(", ")}`
                    : "No models available")
            });

            if (!result.success) {
                setError(`API Check Failed: ${result.error}`);
            }
        }).catch((err) => {
            setApiStatus({
                checked: true,
                working: false,
                message: err.message || "Failed to check API"
            });
        });
    }, []);

    // Load saved brand kits on mount
    useEffect(() => {
        setSavedBrandKits(getSavedBrandKits());
    }, []);

    // Monitor document selection for color suggestions (polling every 2 seconds)
    useEffect(() => {
        if (!brandKit || state !== "ready") {
            return;
        }

        let intervalId: ReturnType<typeof setInterval> | null = null;

        const checkSelection = async () => {
            try {
                const result = await sandboxProxy.checkTextColorMatch(brandKit);

                // Debug logging to help diagnose issues
                if (result.isTextElement) {
                    console.log("🎨 Color check result:", {
                        hasMatch: result.hasMatch,
                        detectedColor: result.detectedColor,
                        suggestedColor: result.suggestedColor,
                        colorRole: result.colorRole
                    });
                } else {
                    console.log("ℹ️ Selection check - not a text element or nothing selected");
                    // If selection changed to non-text, reset dismissed state for both color and typography
                    if (dismissedSuggestionKeyRef.current !== null) {
                        dismissedSuggestionKeyRef.current = null;
                    }
                    if (dismissedTypographyKeyRef.current !== null) {
                        dismissedTypographyKeyRef.current = null;
                    }
                }

                // Create a unique key for this suggestion (detected color + suggested color)
                // This helps track if we've dismissed suggestion for this specific text element
                const currentSuggestionKey = result.isTextElement && result.detectedColor && result.suggestedColor
                    ? `${result.detectedColor}-${result.suggestedColor}`
                    : null;

                // Reset dismissed state if suggestion key changed (different text element selected)
                if (currentSuggestionKey && dismissedSuggestionKeyRef.current && currentSuggestionKey !== dismissedSuggestionKeyRef.current) {
                    dismissedSuggestionKeyRef.current = null;
                }

                // If text element selected and color doesn't match brand kit
                if (result.isTextElement && !result.hasMatch && result.suggestedColor && result.detectedColor) {
                    // Only show suggestion if it hasn't been dismissed for this selection
                    const isDismissed = currentSuggestionKey === dismissedSuggestionKeyRef.current;
                    if (isDismissed) {
                        // Suggestion was dismissed for this element, don't show again
                        setColorSuggestion((prev) => {
                            if (prev?.show) {
                                return null;
                            }
                            return prev;
                        });
                    } else {
                        // Selection changed or new suggestion - show it
                        setColorSuggestion((prev) => {
                            // Only update if different from current suggestion to avoid flickering
                            if (!prev ||
                                prev.detectedColor !== result.detectedColor ||
                                prev.suggestedColor !== result.suggestedColor) {
                                return {
                                    show: true,
                                    detectedColor: result.detectedColor,
                                    suggestedColor: result.suggestedColor,
                                    colorRole: result.colorRole || 'primary'
                                };
                            }
                            return prev;
                        });
                    }
                } else {
                    // Hide suggestion if no text selected or color matches
                    // Also reset dismissed state if selection changed (no text selected now)
                    if (!result.isTextElement && dismissedSuggestionKeyRef.current !== null) {
                        dismissedSuggestionKeyRef.current = null;
                    }
                    setColorSuggestion((prev) => {
                        if (prev?.show) {
                            return null;
                        }
                        return prev;
                    });
                }
            } catch (error) {
                // Log error for debugging
                console.log("Error checking selection color:", error);
            }

            // Also check typography match
            try {
                const typoResult = await sandboxProxy.checkTextTypographyMatch(brandKit);
                console.log("🔤 Typography check result:", typoResult);

                // Create a unique key for typography suggestion
                const currentTypographyKey = typoResult.isTextElement && typoResult.detectedFontFamily && typoResult.suggestedTypography
                    ? `${typoResult.detectedFontFamily}-${typoResult.suggestedTypography.fontFamily}`
                    : null;

                // Reset dismissed state if typography key changed
                if (currentTypographyKey && dismissedTypographyKeyRef.current && currentTypographyKey !== dismissedTypographyKeyRef.current) {
                    dismissedTypographyKeyRef.current = null;
                }

                // If text element selected and typography doesn't match brand kit
                if (typoResult.isTextElement && !typoResult.hasMatch && typoResult.suggestedTypography && typoResult.detectedFontFamily) {
                    const isDismissed = currentTypographyKey === dismissedTypographyKeyRef.current;
                    if (!isDismissed) {
                        setTypographySuggestion((prev) => {
                            if (!prev ||
                                prev.detectedFontFamily !== typoResult.detectedFontFamily ||
                                prev.suggestedTypography.fontFamily !== typoResult.suggestedTypography!.fontFamily) {
                                return {
                                    show: true,
                                    detectedFontFamily: typoResult.detectedFontFamily,
                                    suggestedTypography: typoResult.suggestedTypography,
                                    typographyRole: typoResult.typographyRole || 'heading'
                                };
                            }
                            return prev;
                        });
                    } else {
                        setTypographySuggestion((prev) => {
                            if (prev?.show) {
                                return null;
                            }
                            return prev;
                        });
                    }
                } else {
                    // Hide suggestion if no text selected or typography matches
                    if (!typoResult.isTextElement && dismissedTypographyKeyRef.current !== null) {
                        dismissedTypographyKeyRef.current = null;
                    }
                    setTypographySuggestion((prev) => {
                        if (prev?.show) {
                            return null;
                        }
                        return prev;
                    });
                }
            } catch (error) {
                console.log("Error checking selection typography:", error);
            }
        };

        // Check immediately, then set up polling
        checkSelection();
        intervalId = setInterval(checkSelection, 2000); // Check every 2 seconds

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [brandKit, state, sandboxProxy]);

    const handleFileSelect = async (file: File) => {
        setState("uploading");
        setError(null);
        setUploadedFileName(file.name);

        // Store the image data URL for display in modal
        const reader = new FileReader();
        reader.onload = () => {
            setUploadedImageDataUrl(reader.result as string);
        };
        reader.readAsDataURL(file);

        // Store reference image as base64 for template generation
        const imageBase64 = await fileToBase64(file);
        setReferenceImageBase64(imageBase64);

        try {
            setState("analyzing");

            // Extract brand kit using Mistral API
            const extractionResult = await extractBrandKitFromImage(file);

            // Transform to structured brand kit
            const transformedBrandKit = transformToBrandKit(extractionResult);
            setBrandKit(transformedBrandKit);
            setIsViewingSavedKit(false); // Mark as newly generated

            // Initialize PDF selections - select all by default
            const allColors = [
                ...transformedBrandKit.colors.primary.map(c => c.hex),
                ...transformedBrandKit.colors.secondary.map(c => c.hex),
                ...transformedBrandKit.colors.accent.map(c => c.hex),
                ...transformedBrandKit.colors.neutral.map(c => c.hex),
            ];
            const allTypographyIndices = transformedBrandKit.typography.map((_, i) => i);

            setSelectedForPDF({
                colors: allColors,
                typography: allTypographyIndices,
                spacing: true,
                contrastRules: true,
                communicationStyle: false,
                tone: true,
            });

            setState("ready");

        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to extract brand kit");
            setState("error");
            console.error("Error extracting brand kit:", err);
        }
    };


    /**
     * Export brand kit in the specified format
     */
    const handleExportBrandKit = async (format: ExportFormat) => {
        if (!brandKit) {
            setError("No brand kit available. Please extract a brand kit first.");
            setState("error");
            return;
        }

        if (format === "pdf") {
            try {
                setState("exporting");
                setShowExportPanel(false);
                setError(null);

                // Create filtered brand kit based on selections
                const filteredBrandKit: BrandKit = {
                    colors: {
                        primary: brandKit.colors.primary.filter(c => selectedForPDF.colors.includes(c.hex)),
                        secondary: brandKit.colors.secondary.filter(c => selectedForPDF.colors.includes(c.hex)),
                        accent: brandKit.colors.accent.filter(c => selectedForPDF.colors.includes(c.hex)),
                        neutral: brandKit.colors.neutral.filter(c => selectedForPDF.colors.includes(c.hex)),
                    },
                    typography: brandKit.typography.filter((_, i) => selectedForPDF.typography.includes(i)),
                    spacing: selectedForPDF.spacing ? brandKit.spacing : {
                        baseUnit: 8,
                        sectionGap: 32,
                        paragraphGap: 16,
                        elementPadding: 16,
                    },
                    contrastRules: selectedForPDF.contrastRules ? brandKit.contrastRules : undefined,
                    communicationStyle: selectedForPDF.communicationStyle ? brandKit.communicationStyle : undefined,
                    tone: selectedForPDF.tone ? brandKit.tone : undefined,
                    layoutTemplates: brandKit.layoutTemplates || undefined,
                };

                const pdfBlob = await generateBrandGuidelinesPDF(filteredBrandKit);

                if (!pdfBlob || pdfBlob.size === 0) {
                    throw new Error("PDF generation failed - empty file");
                }

                // Create blob URL for opening in new tab (uses blob instead of base64 to avoid long URLs)
                const blobUrl = URL.createObjectURL(pdfBlob);
                setPdfBlobUrl(blobUrl);
                setPdfDownloadLink(blobUrl);
                setState("ready");
            } catch (err) {
                const errorMsg = err instanceof Error ? err.message : "Failed to generate PDF";
                setError(errorMsg);
                setState("error");
            }
        } else if (format === "json") {
            // Future: JSON export
            setError("JSON export coming soon");
            setState("error");
        } else if (format === "zip") {
            // Future: ZIP export
            setError("ZIP export coming soon");
            setState("error");
        }
    };

    const handleReset = () => {

        setState("idle");
        setError(null);
        setBrandKit(null);
        setUploadedFileName(null);
        setUploadedImageDataUrl(null);
        setReferenceImageBase64(null);
        setTemplatePrompt("");
        setIsGeneratingTemplate(false);
        setTemplateProgress("");
        setColorSuggestion(null);
        setTypographySuggestion(null);
        dismissedSuggestionKeyRef.current = null;
        dismissedTypographyKeyRef.current = null;
        setSelectedForPDF({ colors: [], typography: [], spacing: false, contrastRules: false, communicationStyle: false, tone: false });
        setShowExportPanel(false);
        if (pdfBlobUrl) {
            URL.revokeObjectURL(pdfBlobUrl);
            setPdfBlobUrl(null);
        }
        setPdfDownloadLink(null);
        setIsViewingSavedKit(false);
        setShowSaveModal(false);
        setSaveSuccessMessage(null);
        setShowColorsDetail(false);
        setShowTypographyDetail(false);
        setShowSourceImageModal(false);
        setColorApplyError(null);
        setTypographyApplyMessage(null);
        setColorSuggestion(null);
        setTemplatePrompt("");
        setIsGeneratingTemplate(false);
        setTemplateProgress("");
        setReferenceImageBase64(null);
        setSelectedForPDF({
            colors: [],
            typography: [],
            spacing: true,
            contrastRules: true,
            communicationStyle: false,
            tone: true,
        });
    };

    /**
     * Save current brand kit
     */
    const handleSaveBrandKit = () => {
        if (!brandKit) {
            setError("No brand kit to save");
            return;
        }

        // Set default name and show modal
        setSaveKitName(`Brand Kit ${new Date().toLocaleDateString()}`);
        setShowSaveModal(true);
    };

    /**
     * Confirm save brand kit (called from modal)
     */
    const handleConfirmSave = () => {
        if (!brandKit) {
            return;
        }

        const name = saveKitName.trim();
        if (!name || name === "") {
            setError("Please enter a name for the brand kit");
            return;
        }

        const result = saveBrandKit(brandKit, name, uploadedFileName || undefined);
        if (result.success) {
            setSavedBrandKits(getSavedBrandKits());
            setShowSaveModal(false);
            setSaveKitName("");
            setError(null);
            setSaveSuccessMessage("✅ Brand kit saved successfully!");
            setTimeout(() => setSaveSuccessMessage(null), 3000);
        } else {
            setError(result.error || "Failed to save brand kit");
        }
    };

    /**
     * Load a saved brand kit
     */
    const handleLoadSavedBrandKit = (savedKit: SavedBrandKit) => {
        setIsLoadingSavedKit(true);
        setShowSavedKitsModal(false);
        setError(null);
        setIsViewingSavedKit(true); // Mark as viewing saved kit

        // Set the brand kit
        setBrandKit(savedKit.brandKit);
        setUploadedFileName(savedKit.sourceFileName || null);

        // Initialize PDF selections
        const allColors = [
            ...savedKit.brandKit.colors.primary.map(c => c.hex),
            ...savedKit.brandKit.colors.secondary.map(c => c.hex),
            ...savedKit.brandKit.colors.accent.map(c => c.hex),
            ...savedKit.brandKit.colors.neutral.map(c => c.hex),
        ];
        const allTypographyIndices = savedKit.brandKit.typography.map((_, i) => i);

        setSelectedForPDF({
            colors: allColors,
            typography: allTypographyIndices,
            spacing: true,
            contrastRules: true,
            communicationStyle: false,
            tone: true,
        });

        setState("ready");
        setIsLoadingSavedKit(false);
    };

    /**
     * Delete a saved brand kit
     */
    const handleDeleteSavedBrandKit = (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete "${name}"?`)) {
            return;
        }

        const result = deleteSavedBrandKit(id);
        if (result.success) {
            setSavedBrandKits(getSavedBrandKits());
        } else {
            setError(result.error || "Failed to delete brand kit");
        }
    };

    // Convert file to base64
    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const result = reader.result as string;
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    // Helper to convert base64 to Blob
    const base64ToBlob = (base64: string, mimeType: string = 'image/png'): Blob => {
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: mimeType });
    };

    /**
     * Generate a brand kit template
     */
    const handleGenerateTemplate = async () => {
        if (!brandKit || !referenceImageBase64) {
            setError("Brand kit and reference image are required to generate templates");
            return;
        }

        setIsGeneratingTemplate(true);
        setTemplateProgress("");
        setError(null);

        try {
            console.log("🎨 Generating brand kit template...");

            const template = await generateBrandKitTemplate(
                brandKit,
                referenceImageBase64,
                templatePrompt || undefined,
                (progress) => {
                    setTemplateProgress(progress);
                }
            );

            if (template) {
                // Update brand kit with the new template
                const updatedBrandKit = { ...brandKit };
                if (!updatedBrandKit.layoutTemplates) {
                    updatedBrandKit.layoutTemplates = [];
                }

                // Convert GeneratedTemplate to LayoutTemplate format
                updatedBrandKit.layoutTemplates.push({
                    name: template.name,
                    type: template.type,
                    structure: {
                        sections: [
                            {
                                name: "Header",
                                position: { x: 0, y: 0, width: 100, height: 20 },
                                content: "text",
                                recommendedColors: brandKit.colors?.primary?.map((c: any) => c.hex) || []
                            },
                            {
                                name: "Main Content",
                                position: { x: 0, y: 20, width: 100, height: 60 },
                                content: "text",
                                recommendedColors: brandKit.colors?.primary?.map((c: any) => c.hex) || []
                            },
                            {
                                name: "Footer",
                                position: { x: 0, y: 80, width: 100, height: 20 },
                                content: "footer",
                                recommendedColors: brandKit.colors?.neutral?.map((c: any) => c.hex) || []
                            }
                        ]
                    },
                    usage: template.usage,
                    example: template.imageBase64
                });

                setBrandKit(updatedBrandKit);
                setTemplateProgress("");
                console.log("✅ Template generated and added to brand kit:", template.name);
            } else {
                setTemplateProgress("");
                setError("Template generation failed or was skipped. Please check your backend proxy setup.");
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate template");
            setTemplateProgress("");
            console.error("Error generating template:", err);
        } finally {
            setIsGeneratingTemplate(false);
        }
    };

    /**
     * Apply suggested brand kit color to selected text
     */
    const handleApplySuggestedColor = async () => {
        if (!colorSuggestion) return;

        try {
            await sandboxProxy.applyColor(colorSuggestion.suggestedColor);
            // Dismiss suggestion after applying
            setColorSuggestion(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to apply suggested color");
        }
    };

    /**
     * Dismiss color suggestion
     */
    const handleDismissColorSuggestion = () => {
        if (colorSuggestion) {
            // Create unique key for this dismissed suggestion
            const dismissedKey = `${colorSuggestion.detectedColor}-${colorSuggestion.suggestedColor}`;
            dismissedSuggestionKeyRef.current = dismissedKey;
            console.log("🚫 Dismissed color suggestion with key:", dismissedKey);
            setColorSuggestion(null);
        }
    };

    /**
     * Apply suggested brand kit typography to selected text
     */
    const handleApplySuggestedTypography = async () => {
        if (!typographySuggestion) return;

        try {
            const result = await sandboxProxy.applyTypography(typographySuggestion.suggestedTypography);
            // Dismiss suggestion after applying
            setTypographySuggestion(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to apply suggested typography");
        }
    };

    /**
     * Dismiss typography suggestion
     */
    const handleDismissTypographySuggestion = () => {
        if (typographySuggestion) {
            // Create unique key for this dismissed suggestion
            const dismissedKey = `${typographySuggestion.detectedFontFamily}-${typographySuggestion.suggestedTypography.fontFamily}`;
            dismissedTypographyKeyRef.current = dismissedKey;
            console.log("🚫 Dismissed typography suggestion with key:", dismissedKey);
            setTypographySuggestion(null);
        }
    };


    return (
        <Theme system="express" scale="medium" color="light" style={{ backgroundColor: "#f5f5f5", minHeight: "100vh" }}>
            {/* Compact Color Suggestion Banner - Fixed at top */}
            {colorSuggestion && colorSuggestion.show && (
                <div style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 1000,
                    padding: "8px 12px",
                    backgroundColor: "#fff3cd",
                    borderBottom: "2px solid #ffc107",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "11px"
                }}>
                    <span style={{ fontWeight: "bold", color: "#856404", flexShrink: 0 }}>💡</span>
                    <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span style={{ color: "#856404" }}>Use brand <strong>{colorSuggestion.colorRole}</strong>?</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                            <div style={{
                                width: "16px",
                                height: "16px",
                                backgroundColor: colorSuggestion.detectedColor,
                                borderRadius: "2px",
                                border: "1px solid #ddd"
                            }}></div>
                            <span style={{ color: "#999" }}>→</span>
                            <div style={{
                                width: "16px",
                                height: "16px",
                                backgroundColor: colorSuggestion.suggestedColor,
                                borderRadius: "2px",
                                border: "1px solid #ddd"
                            }}></div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <button
                            onClick={handleApplySuggestedColor}
                            style={{
                                fontSize: "10px",
                                padding: "4px 10px",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "3px",
                                cursor: "pointer",
                                fontWeight: "bold"
                            }}
                        >
                            Apply
                        </button>
                        <button
                            onClick={handleDismissColorSuggestion}
                            style={{
                                fontSize: "10px",
                                padding: "4px 10px",
                                backgroundColor: "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "3px",
                                cursor: "pointer"
                            }}
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Compact Typography Suggestion Banner - Fixed at top */}
            {typographySuggestion && typographySuggestion.show && (
                <div style={{
                    position: "sticky",
                    top: colorSuggestion && colorSuggestion.show ? "40px" : "0",
                    zIndex: 999,
                    padding: "8px 12px",
                    backgroundColor: "#e3f2fd",
                    borderBottom: "2px solid #2196f3",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "11px"
                }}>
                    <span style={{ fontWeight: "bold", color: "#1565c0", flexShrink: 0 }}>✍️</span>
                    <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <span style={{ color: "#1565c0" }}>Use brand <strong>{typographySuggestion.typographyRole}</strong> font?</span>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                            <span style={{ color: "#666", fontFamily: "monospace", fontSize: "9px" }}>{typographySuggestion.detectedFontFamily}</span>
                            <span style={{ color: "#999" }}>→</span>
                            <span style={{ color: "#1565c0", fontWeight: "bold", fontSize: "10px" }}>{typographySuggestion.suggestedTypography.fontFamily}</span>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                        <button
                            onClick={handleApplySuggestedTypography}
                            style={{
                                fontSize: "10px",
                                padding: "4px 10px",
                                backgroundColor: "#28a745",
                                color: "white",
                                border: "none",
                                borderRadius: "3px",
                                cursor: "pointer",
                                fontWeight: "bold"
                            }}
                        >
                            Apply
                        </button>
                        <button
                            onClick={handleDismissTypographySuggestion}
                            style={{
                                fontSize: "10px",
                                padding: "4px 10px",
                                backgroundColor: "#6c757d",
                                color: "white",
                                border: "none",
                                borderRadius: "3px",
                                cursor: "pointer"
                            }}
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}
            <div className="container">
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                    padding: "12px 16px",
                    backgroundColor: "#800020",
                    borderRadius: "6px",
                    marginLeft: "-16px",
                    marginRight: "-16px"
                }}>
                    <h2 style={{ marginTop: 0, marginBottom: 0, fontSize: "24px", fontWeight: "bold", color: "white" }}>
                        BrandCap.ai
                    </h2>
                    <Button
                        size="m"
                        variant="secondary"
                        onClick={() => {
                            setSavedBrandKits(getSavedBrandKits());
                            setShowSavedKitsModal(true);
                        }}
                        style={{
                            whiteSpace: "nowrap",
                            minWidth: "fit-content"
                        }}
                    >
                        📚 Saved ({savedBrandKits.length})
                    </Button>
                </div>
                {state !== "ready" && (
                    <p style={{ marginBottom: "16px", fontSize: "12px", color: "#666" }}>
                        Create your brand kit from screenshots. We extract colors, typography & design elements to build a complete brand guide. Get AI-generated templates, real-time color & font suggestions, and export to PDF.
                    </p>
                )}

                {/* API Status Indicator */}
                {apiStatus.checked && (
                    <div style={{
                        marginBottom: "16px",
                        padding: "8px 12px",
                        borderRadius: "4px",
                        backgroundColor: apiStatus.working ? "#e8f5e9" : "#ffebee",
                        border: `1px solid ${apiStatus.working ? "#4caf50" : "#f44336"}`,
                        fontSize: "11px"
                    }}>
                        <strong>{apiStatus.working ? "✅" : "❌"} API Status:</strong>{" "}
                        {apiStatus.working
                            ? `Connected${apiStatus.message ? ` - ${apiStatus.message}` : ""}`
                            : apiStatus.message || "Not connected"}
                    </div>
                )}

                {state === "idle" && (
                    <div style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        minHeight: "300px"
                    }}>
                        <FileUpload
                            onFileSelect={handleFileSelect}
                            disabled={false}
                        />
                    </div>
                )}

                {state === "uploading" && (
                    <div style={{
                        padding: "24px",
                        backgroundColor: "#f8f9fa",
                        borderRadius: "12px",
                        border: "2px dashed #0066cc",
                        textAlign: "center"
                    }}>
                        <div style={{
                            width: "48px",
                            height: "48px",
                            margin: "0 auto 16px",
                            border: "4px solid #e0e0e0",
                            borderTop: "4px solid #0066cc",
                            borderRadius: "50%",
                            animation: "spin 1s linear infinite"
                        }}></div>
                        <p style={{
                            fontSize: "16px",
                            fontWeight: "600",
                            color: "#333",
                            marginBottom: "8px"
                        }}>
                            📤 Uploading File
                        </p>
                        <p style={{
                            fontSize: "12px",
                            color: "#666",
                            margin: 0
                        }}>
                            {uploadedFileName}
                        </p>
                    </div>
                )}

                {state === "analyzing" && (
                    <div style={{
                        padding: "24px 24px 16px 24px",
                        backgroundColor: "#f8f9fa",
                        borderRadius: "12px",
                        border: "2px solid #e0e0e0",
                        textAlign: "center"
                    }}>
                        <div style={{
                            width: "64px",
                            height: "64px",
                            margin: "0 auto 20px",
                            position: "relative",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}>
                            <div style={{
                                width: "64px",
                                height: "64px",
                                border: "4px solid #e0e0e0",
                                borderTop: "4px solid #0066cc",
                                borderRadius: "50%",
                                animation: "spin 1s linear infinite",
                                position: "absolute"
                            }}></div>
                            <div style={{
                                fontSize: "32px"
                            }}>🔍</div>
                        </div>
                        <p style={{
                            fontSize: "18px",
                            fontWeight: "600",
                            color: "#333",
                            marginBottom: "12px"
                        }}>
                            Analyzing Image with AI
                        </p>
                        <p style={{
                            fontSize: "13px",
                            color: "#666",
                            marginBottom: "12px",
                            lineHeight: "1.5"
                        }}>
                            Extracting colors, typography, and design elements...
                        </p>
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                            alignItems: "center"
                        }}>
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "12px",
                                color: "#666"
                            }}>
                                <div style={{
                                    width: "8px",
                                    height: "8px",
                                    backgroundColor: "#4caf50",
                                    borderRadius: "50%",
                                    animation: "pulse 1.5s ease-in-out infinite"
                                }}></div>
                                <span>Extracting colors...</span>
                            </div>
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "12px",
                                color: "#666"
                            }}>
                                <div style={{
                                    width: "8px",
                                    height: "8px",
                                    backgroundColor: "#4caf50",
                                    borderRadius: "50%",
                                    animation: "pulse 1.5s ease-in-out infinite 0.3s"
                                }}></div>
                                <span>Analyzing typography...</span>
                            </div>
                            <div style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "12px",
                                color: "#666"
                            }}>
                                <div style={{
                                    width: "8px",
                                    height: "8px",
                                    backgroundColor: "#4caf50",
                                    borderRadius: "50%",
                                    animation: "pulse 1.5s ease-in-out infinite 0.6s"
                                }}></div>
                                <span>Processing design elements...</span>
                            </div>
                        </div>
                        <p style={{
                            fontSize: "11px",
                            color: "#999",
                            marginTop: "20px",
                            fontStyle: "italic"
                        }}>
                            This may take 30-60 seconds...
                        </p>
                    </div>
                )}

                {saveSuccessMessage && (
                    <div style={{
                        marginBottom: "16px",
                        padding: "12px",
                        backgroundColor: "#e8f5e9",
                        borderRadius: "8px",
                        border: "1px solid #4caf50",
                        color: "#2e7d32",
                        fontSize: "12px",
                        fontWeight: "bold",
                    }}>
                        {saveSuccessMessage}
                    </div>
                )}

                {state === "error" && (
                    <div>
                        <p style={{ color: "#d32f2f", marginBottom: "16px" }}>
                            ❌ {error || "An error occurred"}
                        </p>
                        <Button size="m" onClick={handleReset}>
                            Try Again
                        </Button>
                    </div>
                )}

                {state === "ready" && brandKit && (
                    <div>
                        {showColorsDetail ? (
                            <div>
                                {/* Back Button */}
                                <div style={{ marginBottom: "20px" }}>
                                    <Button
                                        size="m"
                                        variant="secondary"
                                        onClick={() => {
                                            setShowColorsDetail(false);
                                            setColorApplyError(null);
                                        }}
                                        style={{
                                            backgroundColor: "#f5f5f5",
                                            border: "1px solid #d0d0d0",
                                            color: "#333"
                                        }}
                                    >
                                        ← Back
                                    </Button>
                                </div>

                                {/* Colors Detail Section */}
                                <div style={{
                                    marginBottom: "20px",
                                    padding: "20px",
                                    border: "1px solid #e0e0e0",
                                    borderRadius: "8px"
                                }}>
                                    <h3 style={{
                                        fontSize: "18px",
                                        fontWeight: "600",
                                        marginBottom: "24px",
                                        marginTop: "0",
                                        color: "#333",
                                        textAlign: "center"
                                    }}>
                                        🎨 Colors
                                    </h3>

                                    {colorApplyError && (
                                        <div style={{
                                            marginBottom: "16px",
                                            padding: "12px",
                                            backgroundColor: "#ffebee",
                                            borderRadius: "6px",
                                            border: "1px solid #f44336",
                                            textAlign: "center"
                                        }}>
                                            <p style={{
                                                fontSize: "12px",
                                                color: "#d32f2f",
                                                margin: 0
                                            }}>
                                                ⚠️ {colorApplyError}
                                            </p>
                                        </div>
                                    )}

                                    {/* Primary Colors */}
                                    {brandKit.colors.primary.length > 0 && (
                                        <div style={{ marginBottom: "32px" }}>
                                            <h4 style={{
                                                fontSize: "14px",
                                                fontWeight: "600",
                                                marginBottom: "16px",
                                                color: "#333",
                                                textAlign: "center"
                                            }}>
                                                Primary Colors
                                            </h4>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>
                                                {brandKit.colors.primary.map((color, i) => (
                                                    <div key={`primary-detail-${i}`} style={{
                                                        padding: "12px",
                                                        backgroundColor: "white",
                                                        borderRadius: "8px",
                                                        border: "1px solid #e0e0e0",
                                                        width: "160px",
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "10px",
                                                        alignItems: "center"
                                                    }}>
                                                        <div style={{
                                                            width: "100%",
                                                            height: "60px",
                                                            backgroundColor: color.hex,
                                                            borderRadius: "4px",
                                                            border: "1px solid #ddd"
                                                        }}></div>
                                                        <div style={{ fontSize: "12px", fontWeight: "600", color: "#333", textAlign: "center", width: "100%" }}>
                                                            {color.hex}
                                                        </div>
                                                        <Button
                                                            size="s"
                                                            onClick={async () => {
                                                                setColorApplyError(null);
                                                                try {
                                                                    await sandboxProxy.applyColor(color.hex);
                                                                } catch (err) {
                                                                    const errorMessage = err instanceof Error ? err.message : "Failed to apply color";
                                                                    setColorApplyError(errorMessage);
                                                                    // Clear error after 5 seconds
                                                                    setTimeout(() => setColorApplyError(null), 5000);
                                                                }
                                                            }}
                                                            style={{
                                                                width: "100%",
                                                                marginTop: "4px",
                                                                backgroundColor: "#0066cc",
                                                                color: "white",
                                                                border: "none"
                                                            }}
                                                        >
                                                            Apply
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Secondary Colors */}
                                    {brandKit.colors.secondary.length > 0 && (
                                        <div style={{ marginBottom: "32px" }}>
                                            <h4 style={{
                                                fontSize: "14px",
                                                fontWeight: "600",
                                                marginBottom: "16px",
                                                color: "#333",
                                                textAlign: "center"
                                            }}>
                                                Secondary Colors
                                            </h4>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>
                                                {brandKit.colors.secondary.map((color, i) => (
                                                    <div key={`secondary-detail-${i}`} style={{
                                                        padding: "12px",
                                                        backgroundColor: "white",
                                                        borderRadius: "8px",
                                                        border: "1px solid #e0e0e0",
                                                        width: "160px",
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "10px",
                                                        alignItems: "center"
                                                    }}>
                                                        <div style={{
                                                            width: "100%",
                                                            height: "60px",
                                                            backgroundColor: color.hex,
                                                            borderRadius: "4px",
                                                            border: "1px solid #ddd"
                                                        }}></div>
                                                        <div style={{ fontSize: "12px", fontWeight: "600", color: "#333", textAlign: "center", width: "100%" }}>
                                                            {color.hex}
                                                        </div>
                                                        <Button
                                                            size="s"
                                                            onClick={async () => {
                                                                setColorApplyError(null);
                                                                try {
                                                                    await sandboxProxy.applyColor(color.hex);
                                                                } catch (err) {
                                                                    const errorMessage = err instanceof Error ? err.message : "Failed to apply color";
                                                                    setColorApplyError(errorMessage);
                                                                    // Clear error after 5 seconds
                                                                    setTimeout(() => setColorApplyError(null), 5000);
                                                                }
                                                            }}
                                                            style={{
                                                                width: "100%",
                                                                marginTop: "4px",
                                                                backgroundColor: "#0066cc",
                                                                color: "white",
                                                                border: "none"
                                                            }}
                                                        >
                                                            Apply
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Accent Colors */}
                                    {brandKit.colors.accent.length > 0 && (
                                        <div style={{ marginBottom: "32px" }}>
                                            <h4 style={{
                                                fontSize: "14px",
                                                fontWeight: "600",
                                                marginBottom: "16px",
                                                color: "#333",
                                                textAlign: "center"
                                            }}>
                                                Accent Colors
                                            </h4>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>
                                                {brandKit.colors.accent.map((color, i) => (
                                                    <div key={`accent-detail-${i}`} style={{
                                                        padding: "12px",
                                                        backgroundColor: "white",
                                                        borderRadius: "8px",
                                                        border: "1px solid #e0e0e0",
                                                        width: "160px",
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "10px",
                                                        alignItems: "center"
                                                    }}>
                                                        <div style={{
                                                            width: "100%",
                                                            height: "60px",
                                                            backgroundColor: color.hex,
                                                            borderRadius: "4px",
                                                            border: "1px solid #ddd"
                                                        }}></div>
                                                        <div style={{ fontSize: "12px", fontWeight: "600", color: "#333", textAlign: "center", width: "100%" }}>
                                                            {color.hex}
                                                        </div>
                                                        <Button
                                                            size="s"
                                                            onClick={async () => {
                                                                setColorApplyError(null);
                                                                try {
                                                                    await sandboxProxy.applyColor(color.hex);
                                                                } catch (err) {
                                                                    const errorMessage = err instanceof Error ? err.message : "Failed to apply color";
                                                                    setColorApplyError(errorMessage);
                                                                    // Clear error after 5 seconds
                                                                    setTimeout(() => setColorApplyError(null), 5000);
                                                                }
                                                            }}
                                                            style={{
                                                                width: "100%",
                                                                marginTop: "4px",
                                                                backgroundColor: "#0066cc",
                                                                color: "white",
                                                                border: "none"
                                                            }}
                                                        >
                                                            Apply
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Neutral Colors */}
                                    {brandKit.colors.neutral.length > 0 && (
                                        <div style={{ marginBottom: "32px" }}>
                                            <h4 style={{
                                                fontSize: "14px",
                                                fontWeight: "600",
                                                marginBottom: "16px",
                                                color: "#333",
                                                textAlign: "center"
                                            }}>
                                                Neutral Colors
                                            </h4>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>
                                                {brandKit.colors.neutral.map((color, i) => (
                                                    <div key={`neutral-detail-${i}`} style={{
                                                        padding: "12px",
                                                        backgroundColor: "white",
                                                        borderRadius: "8px",
                                                        border: "1px solid #e0e0e0",
                                                        width: "160px",
                                                        display: "flex",
                                                        flexDirection: "column",
                                                        gap: "10px",
                                                        alignItems: "center"
                                                    }}>
                                                        <div style={{
                                                            width: "100%",
                                                            height: "60px",
                                                            backgroundColor: color.hex,
                                                            borderRadius: "4px",
                                                            border: "1px solid #ddd"
                                                        }}></div>
                                                        <div style={{ fontSize: "12px", fontWeight: "600", color: "#333", textAlign: "center", width: "100%" }}>
                                                            {color.hex}
                                                        </div>
                                                        <Button
                                                            size="s"
                                                            onClick={async () => {
                                                                setColorApplyError(null);
                                                                try {
                                                                    await sandboxProxy.applyColor(color.hex);
                                                                } catch (err) {
                                                                    const errorMessage = err instanceof Error ? err.message : "Failed to apply color";
                                                                    setColorApplyError(errorMessage);
                                                                    // Clear error after 5 seconds
                                                                    setTimeout(() => setColorApplyError(null), 5000);
                                                                }
                                                            }}
                                                            style={{
                                                                width: "100%",
                                                                marginTop: "4px",
                                                                backgroundColor: "#0066cc",
                                                                color: "white",
                                                                border: "none"
                                                            }}
                                                        >
                                                            Apply
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : showTypographyDetail ? (
                            /* Typography Detail View */
                            <div>
                                {/* Back Button */}
                                <div style={{ marginBottom: "20px" }}>
                                    <Button
                                        size="m"
                                        variant="secondary"
                                        onClick={() => {
                                            setShowTypographyDetail(false);
                                            setTypographyApplyMessage(null);
                                        }}
                                        style={{
                                            backgroundColor: "#f5f5f5",
                                            border: "1px solid #d0d0d0",
                                            color: "#333"
                                        }}
                                    >
                                        ← Back
                                    </Button>
                                </div>

                                {/* Typography Detail Section */}
                                <div style={{
                                    marginBottom: "20px",
                                    padding: "20px",
                                    border: "1px solid #e0e0e0",
                                    borderRadius: "8px"
                                }}>
                                    <h3 style={{
                                        fontSize: "18px",
                                        fontWeight: "600",
                                        marginBottom: "24px",
                                        marginTop: "0",
                                        color: "#333",
                                        textAlign: "center"
                                    }}>
                                        ✍️ Typography
                                    </h3>

                                    {typographyApplyMessage && (
                                        <div style={{
                                            marginBottom: "16px",
                                            padding: "12px",
                                            backgroundColor: typographyApplyMessage.includes("Failed") || typographyApplyMessage.includes("error")
                                                ? "#ffebee"
                                                : "#e8f5e9",
                                            borderRadius: "6px",
                                            border: typographyApplyMessage.includes("Failed") || typographyApplyMessage.includes("error")
                                                ? "1px solid #f44336"
                                                : "1px solid #4caf50",
                                            textAlign: "center"
                                        }}>
                                            <p style={{
                                                fontSize: "12px",
                                                color: typographyApplyMessage.includes("Failed") || typographyApplyMessage.includes("error")
                                                    ? "#d32f2f"
                                                    : "#2e7d32",
                                                margin: 0
                                            }}>
                                                {typographyApplyMessage.includes("Failed") || typographyApplyMessage.includes("error") ? "⚠️" : "✅"} {typographyApplyMessage}
                                            </p>
                                        </div>
                                    )}

                                    {/* Typography Blocks */}
                                    {brandKit.typography.length > 0 && (
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "center" }}>
                                            {brandKit.typography.map((typo, i) => (
                                                <div key={`typo-detail-${i}`} style={{
                                                    padding: "16px",
                                                    backgroundColor: "white",
                                                    borderRadius: "8px",
                                                    border: "1px solid #e0e0e0",
                                                    width: "200px",
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    gap: "12px",
                                                    alignItems: "center"
                                                }}>
                                                    <div style={{
                                                        fontSize: "32px",
                                                        fontWeight: typo.fontWeight === "bold" ? "bold" : typo.fontWeight === "medium" ? "500" : "normal",
                                                        fontFamily: typo.fontFamily,
                                                        color: "#333",
                                                        textAlign: "center",
                                                        width: "100%",
                                                        padding: "12px",
                                                        backgroundColor: "#f9f9f9",
                                                        borderRadius: "4px"
                                                    }}>
                                                        Aa
                                                    </div>
                                                    <div style={{ width: "100%" }}>
                                                        <div style={{ fontSize: "13px", fontWeight: "600", color: "#333", textAlign: "center", marginBottom: "4px" }}>
                                                            {typo.role.charAt(0).toUpperCase() + typo.role.slice(1)}
                                                        </div>
                                                        <div style={{ fontSize: "12px", color: "#666", textAlign: "center", marginBottom: "4px" }}>
                                                            {typo.fontFamily}
                                                        </div>
                                                        <div style={{ fontSize: "11px", color: "#999", textAlign: "center" }}>
                                                            {typo.fontWeight}
                                                            {typo.fontSize && ` • ${typo.fontSize}px`}
                                                        </div>
                                                    </div>
                                                    <Button
                                                        size="s"
                                                        onClick={async () => {
                                                            setTypographyApplyMessage(null);
                                                            try {
                                                                const result = await sandboxProxy.applyTypography({
                                                                    fontFamily: typo.fontFamily,
                                                                    fontWeight: typo.fontWeight,
                                                                    fontSize: typo.fontSize
                                                                });
                                                                setTypographyApplyMessage(result.message);
                                                                // Clear message after 5 seconds
                                                                setTimeout(() => setTypographyApplyMessage(null), 5000);
                                                            } catch (err) {
                                                                const errorMessage = err instanceof Error ? err.message : "Failed to apply typography";
                                                                setTypographyApplyMessage(errorMessage);
                                                                setTimeout(() => setTypographyApplyMessage(null), 5000);
                                                            }
                                                        }}
                                                        style={{
                                                            width: "100%",
                                                            marginTop: "4px",
                                                            backgroundColor: "#0066cc",
                                                            color: "white",
                                                            border: "none"
                                                        }}
                                                    >
                                                        Apply
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : showTemplateGeneration ? (
                            <div>
                                {/* Back Button */}
                                <div style={{ marginBottom: "20px" }}>
                                    <Button
                                        size="m"
                                        variant="secondary"
                                        onClick={() => setShowTemplateGeneration(false)}
                                        style={{
                                            backgroundColor: "#f5f5f5",
                                            border: "1px solid #d0d0d0",
                                            color: "#333"
                                        }}
                                    >
                                        ← Back
                                    </Button>
                                </div>

                                {/* Template Generation Section */}
                                <div style={{
                                    marginBottom: "20px",
                                    padding: "20px",
                                    border: "1px solid #e0e0e0",
                                    borderRadius: "8px"
                                }}>
                                    <h3 style={{
                                        fontSize: "18px",
                                        fontWeight: "600",
                                        marginBottom: "24px",
                                        marginTop: "0",
                                        color: "#333",
                                        textAlign: "center"
                                    }}>
                                        🎨 AI Template Generation
                                    </h3>

                                    {/* Template Generation Form */}
                                    <div style={{
                                        marginBottom: "24px",
                                        padding: "16px",
                                        backgroundColor: "#f0f7ff",
                                        borderRadius: "8px",
                                        border: "1px solid #b3d9ff"
                                    }}>
                                        <div style={{ marginBottom: "12px" }}>
                                            <label style={{
                                                display: "block",
                                                fontSize: "12px",
                                                fontWeight: "bold",
                                                marginBottom: "6px"
                                            }}>
                                                Template Instructions (Optional):
                                            </label>
                                            <textarea
                                                value={templatePrompt}
                                                onChange={(e) => setTemplatePrompt(e.target.value)}
                                                placeholder="Enter custom instructions for template generation. For example: 'Create a modern website header template' or 'Design a social media post template with emphasis on the logo'..."
                                                style={{
                                                    width: "100%",
                                                    minHeight: "80px",
                                                    padding: "8px",
                                                    fontSize: "11px",
                                                    fontFamily: "inherit",
                                                    border: "1px solid #ccc",
                                                    borderRadius: "4px",
                                                    resize: "vertical",
                                                    boxSizing: "border-box"
                                                }}
                                                rows={4}
                                                disabled={isGeneratingTemplate}
                                            />
                                            <p style={{ fontSize: "10px", color: "#666", marginTop: "6px" }}>
                                                Customize how templates should be generated based on your brand kit. Leave empty to use default template generation.
                                            </p>
                                        </div>
                                        <button
                                            onClick={handleGenerateTemplate}
                                            disabled={isGeneratingTemplate || !referenceImageBase64}
                                            style={{
                                                fontSize: "12px",
                                                padding: "8px 16px",
                                                backgroundColor: isGeneratingTemplate ? "#ccc" : "#007bff",
                                                color: "white",
                                                border: "none",
                                                borderRadius: "4px",
                                                cursor: isGeneratingTemplate || !referenceImageBase64 ? "not-allowed" : "pointer",
                                                fontWeight: "bold"
                                            }}
                                        >
                                            {isGeneratingTemplate ? "Generating Template..." : "Generate Template"}
                                        </button>
                                        {isGeneratingTemplate && templateProgress && (
                                            <div style={{
                                                marginTop: "12px",
                                                padding: "8px",
                                                backgroundColor: "#e3f2fd",
                                                borderRadius: "4px",
                                                fontSize: "10px",
                                                color: "#666"
                                            }}>
                                                {templateProgress}
                                            </div>
                                        )}
                                    </div>

                                    {/* Brand Templates Display Section */}
                                    {brandKit.layoutTemplates && brandKit.layoutTemplates.length > 0 && (
                                        <div style={{
                                            marginBottom: "16px",
                                            padding: "16px",
                                            backgroundColor: "#f9f9f9",
                                            borderRadius: "8px",
                                            border: "1px solid #e0e0e0"
                                        }}>
                                            <p style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "12px" }}>
                                                🎨 Generated Templates
                                            </p>
                                            {brandKit.layoutTemplates.map((template, index) => (
                                                <div key={index} style={{
                                                    marginBottom: index < brandKit.layoutTemplates!.length - 1 ? "16px" : "0",
                                                    padding: "12px",
                                                    backgroundColor: "white",
                                                    borderRadius: "6px",
                                                    border: "1px solid #ddd"
                                                }}>
                                                    <div style={{ fontSize: "13px", fontWeight: "bold", marginBottom: "6px" }}>
                                                        {template.name}
                                                    </div>
                                                    {template.usage && (
                                                        <div style={{ fontSize: "10px", color: "#666", marginBottom: "8px" }}>
                                                            {template.usage}
                                                        </div>
                                                    )}
                                                    {template.example && (
                                                        <div style={{ marginTop: "10px" }}>
                                                            <img
                                                                src={`data:image/png;base64,${template.example}`}
                                                                alt={template.name}
                                                                style={{
                                                                    maxWidth: "100%",
                                                                    height: "auto",
                                                                    borderRadius: "6px",
                                                                    border: "1px solid #ccc",
                                                                    marginBottom: "8px"
                                                                }}
                                                            />
                                                            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                                                                <button
                                                                    onClick={async () => {
                                                                        try {
                                                                            const blob = base64ToBlob(template.example!, 'image/png');
                                                                            await addOnUISdk.app.document.addImage(blob, {
                                                                                title: template.name,
                                                                                author: "Brand Kit Template Generator"
                                                                            });
                                                                            console.log(`✅ Added template ${template.name} to document`);
                                                                        } catch (error) {
                                                                            console.error("Error adding template to canvas:", error);
                                                                            setError("Failed to add template to canvas. Please try again.");
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        fontSize: "11px",
                                                                        padding: "6px 12px",
                                                                        backgroundColor: "#28a745",
                                                                        color: "white",
                                                                        border: "none",
                                                                        borderRadius: "4px",
                                                                        cursor: "pointer",
                                                                        fontWeight: "500"
                                                                    }}
                                                                >
                                                                    Apply to Canvas
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        const blob = base64ToBlob(template.example!, 'image/png');
                                                                        const url = URL.createObjectURL(blob);
                                                                        const a = document.createElement('a');
                                                                        a.href = url;
                                                                        a.download = `${template.name.replace(/\s+/g, '-')}-template.png`;
                                                                        document.body.appendChild(a);
                                                                        a.click();
                                                                        document.body.removeChild(a);
                                                                        URL.revokeObjectURL(url);
                                                                    }}
                                                                    style={{
                                                                        fontSize: "11px",
                                                                        padding: "6px 12px",
                                                                        backgroundColor: "#007bff",
                                                                        color: "white",
                                                                        border: "none",
                                                                        borderRadius: "4px",
                                                                        cursor: "pointer",
                                                                        fontWeight: "500"
                                                                    }}
                                                                >
                                                                    Download Image
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Brand Kit Extracted Header */}
                                <div style={{
                                    marginBottom: "16px",
                                    padding: "12px 14px",
                                    backgroundColor: "#e8f5e9",
                                    borderRadius: "6px",
                                    border: "1px solid #4caf50",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "flex-start",
                                    gap: "12px",
                                    overflow: "hidden"
                                }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "6px",
                                            marginBottom: "6px",
                                            flexWrap: "wrap"
                                        }}>
                                            <span style={{ fontSize: "16px", flexShrink: 0 }}>✅</span>
                                            <p style={{
                                                fontSize: "14px",
                                                fontWeight: "600",
                                                margin: 0,
                                                color: "#2e7d32",
                                                flexShrink: 0
                                            }}>
                                                Brand Kit Extracted
                                            </p>
                                        </div>
                                        {uploadedFileName && (
                                            <div style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                marginLeft: "22px",
                                                marginTop: "2px"
                                            }}>
                                                <span style={{
                                                    fontSize: "10px",
                                                    color: "#666",
                                                    fontWeight: "500"
                                                }}>Source:</span>
                                                <button
                                                    onClick={() => setShowSourceImageModal(true)}
                                                    style={{
                                                        fontSize: "10px",
                                                        color: "#0066cc",
                                                        margin: 0,
                                                        padding: "0",
                                                        background: "none",
                                                        border: "none",
                                                        cursor: "pointer",
                                                        textDecoration: "underline",
                                                        textDecorationColor: "#0066cc",
                                                        maxWidth: "100%",
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis",
                                                        whiteSpace: "nowrap"
                                                    }}
                                                    title={uploadedFileName}
                                                >
                                                    {uploadedFileName}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <Button
                                        size="s"
                                        variant="secondary"
                                        onClick={handleReset}
                                        style={{
                                            backgroundColor: "#f5f5f5",
                                            border: "1px solid #d0d0d0",
                                            color: "#333",
                                            flexShrink: 0,
                                            padding: "6px 10px",
                                            fontSize: "11px"
                                        }}
                                    >
                                        🔄 Reset
                                    </Button>
                                </div>

                                {/* Colors Preview */}
                                {(brandKit.colors.primary.length > 0 ||
                                    brandKit.colors.secondary.length > 0 ||
                                    brandKit.colors.accent.length > 0 ||
                                    brandKit.colors.neutral.length > 0) && (
                                        <div style={{
                                            marginBottom: "20px",
                                            padding: "14px",
                                            backgroundColor: "#f9f9f9",
                                            borderRadius: "8px",
                                            border: "1px solid #e0e0e0"
                                        }}>
                                            <div style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                marginBottom: "12px"
                                            }}>
                                                <p style={{
                                                    fontSize: "13px",
                                                    fontWeight: "600",
                                                    margin: 0,
                                                    color: "#333"
                                                }}>
                                                    🎨 Colors <span style={{ fontSize: "10px", fontWeight: "normal", color: "#666" }}>(Select for PDF)</span>
                                                </p>
                                                <Button
                                                    size="s"
                                                    variant="secondary"
                                                    onClick={() => setShowColorsDetail(true)}
                                                    style={{
                                                        backgroundColor: "#0066cc",
                                                        color: "white",
                                                        border: "none"
                                                    }}
                                                >
                                                    Open
                                                </Button>
                                            </div>
                                            <div style={{
                                                display: "grid",
                                                gridTemplateColumns: "1fr 1fr",
                                                gap: "8px 12px",
                                                alignItems: "start"
                                            }}>
                                                {brandKit.colors.primary.map((color, i) => (
                                                    <label key={`primary-${i}`} style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "4px",
                                                        cursor: "pointer",
                                                        minHeight: "24px"
                                                    }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedForPDF.colors.includes(color.hex)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: [...selectedForPDF.colors, color.hex]
                                                                    });
                                                                } else {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: selectedForPDF.colors.filter(c => c !== color.hex)
                                                                    });
                                                                }
                                                            }}
                                                            style={{ cursor: "pointer", flexShrink: 0 }}
                                                        />
                                                        <div
                                                            style={{
                                                                width: "24px",
                                                                height: "24px",
                                                                backgroundColor: color.hex,
                                                                borderRadius: "4px",
                                                                border: "1px solid #ddd",
                                                                flexShrink: 0
                                                            }}
                                                        />
                                                        <span style={{ fontSize: "11px", lineHeight: "24px" }}>{color.hex}</span>
                                                    </label>
                                                ))}
                                                {brandKit.colors.secondary.map((color, i) => (
                                                    <label key={`secondary-${i}`} style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "4px",
                                                        cursor: "pointer",
                                                        minHeight: "24px"
                                                    }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedForPDF.colors.includes(color.hex)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: [...selectedForPDF.colors, color.hex]
                                                                    });
                                                                } else {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: selectedForPDF.colors.filter(c => c !== color.hex)
                                                                    });
                                                                }
                                                            }}
                                                            style={{ cursor: "pointer", flexShrink: 0 }}
                                                        />
                                                        <div
                                                            style={{
                                                                width: "24px",
                                                                height: "24px",
                                                                backgroundColor: color.hex,
                                                                borderRadius: "4px",
                                                                border: "1px solid #ddd",
                                                                flexShrink: 0
                                                            }}
                                                        />
                                                        <span style={{ fontSize: "11px", lineHeight: "24px" }}>{color.hex}</span>
                                                    </label>
                                                ))}
                                                {brandKit.colors.accent.map((color, i) => (
                                                    <label key={`accent-${i}`} style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "4px",
                                                        cursor: "pointer",
                                                        minHeight: "24px"
                                                    }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedForPDF.colors.includes(color.hex)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: [...selectedForPDF.colors, color.hex]
                                                                    });
                                                                } else {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: selectedForPDF.colors.filter(c => c !== color.hex)
                                                                    });
                                                                }
                                                            }}
                                                            style={{ cursor: "pointer", flexShrink: 0 }}
                                                        />
                                                        <div
                                                            style={{
                                                                width: "24px",
                                                                height: "24px",
                                                                backgroundColor: color.hex,
                                                                borderRadius: "4px",
                                                                border: "1px solid #ddd",
                                                                flexShrink: 0
                                                            }}
                                                        />
                                                        <span style={{ fontSize: "11px", lineHeight: "24px" }}>{color.hex}</span>
                                                    </label>
                                                ))}
                                                {brandKit.colors.neutral.map((color, i) => (
                                                    <label key={`neutral-${i}`} style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "4px",
                                                        cursor: "pointer",
                                                        minHeight: "24px"
                                                    }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedForPDF.colors.includes(color.hex)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: [...selectedForPDF.colors, color.hex]
                                                                    });
                                                                } else {
                                                                    setSelectedForPDF({
                                                                        ...selectedForPDF,
                                                                        colors: selectedForPDF.colors.filter(c => c !== color.hex)
                                                                    });
                                                                }
                                                            }}
                                                            style={{ cursor: "pointer", flexShrink: 0 }}
                                                        />
                                                        <div
                                                            style={{
                                                                width: "24px",
                                                                height: "24px",
                                                                backgroundColor: color.hex,
                                                                borderRadius: "4px",
                                                                border: "1px solid #ddd",
                                                                flexShrink: 0
                                                            }}
                                                        />
                                                        <span style={{ fontSize: "11px", lineHeight: "24px" }}>{color.hex}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                {/* Typography Preview */}
                                {brandKit.typography.length > 0 && (
                                    <div style={{
                                        marginBottom: "20px",
                                        padding: "14px",
                                        backgroundColor: "#f9f9f9",
                                        borderRadius: "8px",
                                        border: "1px solid #e0e0e0"
                                    }}>
                                        <div style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            marginBottom: "12px"
                                        }}>
                                            <p style={{
                                                fontSize: "13px",
                                                fontWeight: "600",
                                                margin: 0,
                                                color: "#333"
                                            }}>
                                                ✍️ Typography <span style={{ fontSize: "10px", fontWeight: "normal", color: "#666" }}>(Select for PDF)</span>
                                            </p>
                                            <Button
                                                size="s"
                                                variant="secondary"
                                                onClick={() => setShowTypographyDetail(true)}
                                                style={{
                                                    backgroundColor: "#0066cc",
                                                    color: "white",
                                                    border: "none"
                                                }}
                                            >
                                                Open
                                            </Button>
                                        </div>
                                        {brandKit.typography.map((typo, i) => (
                                            <label key={i} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", marginBottom: "4px", cursor: "pointer" }}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedForPDF.typography.includes(i)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setSelectedForPDF({
                                                                ...selectedForPDF,
                                                                typography: [...selectedForPDF.typography, i]
                                                            });
                                                        } else {
                                                            setSelectedForPDF({
                                                                ...selectedForPDF,
                                                                typography: selectedForPDF.typography.filter(idx => idx !== i)
                                                            });
                                                        }
                                                    }}
                                                    style={{ cursor: "pointer" }}
                                                />
                                                <span>{typo.role}: {typo.fontFamily} ({typo.fontWeight})</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {/* Graphics Preview (patterns and illustrations only, no icons) */}

                                {/* Contrast Rules Preview */}
                                {brandKit.contrastRules && brandKit.contrastRules.length > 0 && (
                                    <div style={{
                                        marginBottom: "20px",
                                        padding: "14px",
                                        backgroundColor: "#f9f9f9",
                                        borderRadius: "8px",
                                        border: "1px solid #e0e0e0"
                                    }}>
                                        <p style={{
                                            fontSize: "13px",
                                            fontWeight: "600",
                                            marginBottom: "12px",
                                            color: "#333"
                                        }}>
                                            🎯 Contrast Rules
                                        </p>
                                        {brandKit.contrastRules.map((rule, i) => (
                                            <div key={i} style={{
                                                fontSize: "11px",
                                                marginBottom: i < brandKit.contrastRules.length - 1 ? "8px" : "0",
                                                padding: "4px 8px",
                                                backgroundColor: "#f5f5f5",
                                                borderRadius: "4px"
                                            }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                                                    <div
                                                        style={{
                                                            width: "16px",
                                                            height: "16px",
                                                            backgroundColor: rule.colorPair.foreground,
                                                            borderRadius: "2px",
                                                            border: "1px solid #ddd"
                                                        }}
                                                    />
                                                    <span>on</span>
                                                    <div
                                                        style={{
                                                            width: "16px",
                                                            height: "16px",
                                                            backgroundColor: rule.colorPair.background,
                                                            borderRadius: "2px",
                                                            border: "1px solid #ddd"
                                                        }}
                                                    />
                                                </div>
                                                <div style={{ fontSize: "10px", color: "#666" }}>
                                                    Ratio: {rule.ratio}:1 | Level: {rule.level}
                                                    {rule.usage && ` | ${rule.usage}`}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Communication Style (Advanced/Collapsible) */}
                                {brandKit.communicationStyle && (
                                    <div style={{ marginBottom: "16px" }}>
                                        <button
                                            onClick={() => setShowCommunicationStyle(!showCommunicationStyle)}
                                            style={{
                                                fontSize: "11px",
                                                fontWeight: "bold",
                                                color: "#666",
                                                background: "none",
                                                border: "none",
                                                cursor: "pointer",
                                                padding: "4px 0",
                                                textAlign: "left",
                                                width: "100%",
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "4px"
                                            }}
                                        >
                                            <span>{showCommunicationStyle ? "▼" : "▶"}</span>
                                            <span>Communication Style (Inferred)</span>
                                            <span style={{ fontSize: "9px", fontWeight: "normal", color: "#999", marginLeft: "auto" }}>
                                                AI content rules
                                            </span>
                                        </button>
                                        {showCommunicationStyle && (
                                            <div style={{
                                                fontSize: "10px",
                                                marginTop: "8px",
                                                padding: "8px",
                                                backgroundColor: "#f9f9f9",
                                                borderRadius: "4px",
                                                border: "1px solid #e0e0e0"
                                            }}>
                                                <p style={{ fontSize: "9px", color: "#666", marginBottom: "6px", fontStyle: "italic" }}>
                                                    These rules are inferred from brand materials and used for AI-generated content to maintain brand consistency.
                                                </p>
                                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "10px" }}>
                                                    <div><strong>Formality:</strong> {brandKit.communicationStyle.formality}</div>
                                                    <div><strong>Language:</strong> {brandKit.communicationStyle.languageStyle}</div>
                                                    <div><strong>Audience:</strong> {brandKit.communicationStyle.audienceType}</div>
                                                    <div><strong>CTA Style:</strong> {brandKit.communicationStyle.ctaStyle}</div>
                                                    <div style={{ gridColumn: "1 / -1" }}>
                                                        <strong>Approach:</strong> {brandKit.communicationStyle.communicationApproach}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {!showTemplateGeneration && (
                                    <div style={{
                                        marginTop: "16px",
                                        marginBottom: "16px",
                                        padding: "8px 12px",
                                        backgroundColor: "#f0f7ff",
                                        borderRadius: "6px",
                                        border: "1px solid #b3d9ff",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}
                                        onClick={() => setShowTemplateGeneration(true)}
                                    >
                                        <span style={{ fontSize: "12px", fontWeight: "500", color: "#0066cc" }}>
                                            🎨 Go to AI Template Generation
                                        </span>
                                        <span style={{ fontSize: "12px", color: "#0066cc" }}>→</span>
                                    </div>
                                )}

                                {/* PDF Selection Options */}
                                <div style={{
                                    marginTop: "16px",
                                    padding: "12px",
                                    backgroundColor: "#f9f9f9",
                                    borderRadius: "8px",
                                    border: "1px solid #e0e0e0"
                                }}>
                                    <p style={{ fontSize: "12px", fontWeight: "bold", marginBottom: "8px" }}>
                                        📄 PDF Content Selection:
                                    </p>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px" }}>
                                        <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedForPDF.tone}
                                                onChange={(e) => setSelectedForPDF({ ...selectedForPDF, tone: e.target.checked })}
                                                style={{ cursor: "pointer" }}
                                            />
                                            <span>Brand Tone</span>
                                        </label>
                                        <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedForPDF.spacing}
                                                onChange={(e) => setSelectedForPDF({ ...selectedForPDF, spacing: e.target.checked })}
                                                style={{ cursor: "pointer" }}
                                            />
                                            <span>Spacing System</span>
                                        </label>
                                        {brandKit.contrastRules && brandKit.contrastRules.length > 0 && (
                                            <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedForPDF.contrastRules}
                                                    onChange={(e) => setSelectedForPDF({ ...selectedForPDF, contrastRules: e.target.checked })}
                                                    style={{ cursor: "pointer" }}
                                                />
                                                <span>Contrast Rules</span>
                                            </label>
                                        )}
                                        {brandKit.communicationStyle && (
                                            <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedForPDF.communicationStyle}
                                                    onChange={(e) => setSelectedForPDF({ ...selectedForPDF, communicationStyle: e.target.checked })}
                                                    style={{ cursor: "pointer" }}
                                                />
                                                <span>Communication Style (Inferred)</span>
                                            </label>
                                        )}
                                    </div>
                                </div>

                                {/* Actions */}
                                <div style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "10px",
                                    marginTop: "24px",
                                    padding: "16px",
                                    backgroundColor: "#f9f9f9",
                                    borderRadius: "8px",
                                    border: "1px solid #e0e0e0"
                                }}>
                                    {!isViewingSavedKit && (
                                        <Button
                                            size="m"
                                            variant="secondary"
                                            onClick={handleSaveBrandKit}
                                            style={{ width: "100%" }}
                                        >
                                            💾 Save Brand Kit
                                        </Button>
                                    )}

                                    {/* Export Panel */}
                                    {showExportPanel && (
                                        <div style={{
                                            marginTop: "12px",
                                            padding: "14px",
                                            backgroundColor: "#ffffff",
                                            borderRadius: "6px",
                                            border: "1px solid #d0d0d0"
                                        }}>
                                            <p style={{ fontSize: "12px", fontWeight: "600", marginBottom: "10px", color: "#333" }}>
                                                Choose Export Format:
                                            </p>
                                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                <div style={{ width: "100%" }}>
                                                    <Button
                                                        size="m"
                                                        variant="secondary"
                                                        onClick={() => handleExportBrandKit("pdf")}
                                                        style={{ width: "100%" }}
                                                    >
                                                        📄 Generate Brand Guidelines (PDF)
                                                    </Button>
                                                </div>
                                                {/* Future formats can be added here */}
                                                {/* <div style={{ width: "100%" }}>
                                            <Button size="s" variant="secondary" onClick={() => handleExportBrandKit("json")}>
                                                Brand Kit (JSON)
                                            </Button>
                                        </div>
                                        <div style={{ width: "100%" }}>
                                            <Button size="s" variant="secondary" onClick={() => handleExportBrandKit("zip")}>
                                                Complete Package (ZIP)
                                            </Button>
                                        </div> */}
                                            </div>
                                            <div style={{ marginTop: "8px", width: "100%" }}>
                                                <Button
                                                    size="s"
                                                    variant="secondary"
                                                    onClick={() => setShowExportPanel(false)}
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    )}

                                    {/* PDF Download Link Display */}
                                    {pdfDownloadLink && (
                                        <div style={{
                                            marginTop: "12px",
                                            padding: "12px",
                                            backgroundColor: "#f5f5f5",
                                            backgroundImage: `
                                        linear-gradient(45deg, #e8e8e8 25%, transparent 25%),
                                        linear-gradient(-45deg, #e8e8e8 25%, transparent 25%),
                                        linear-gradient(45deg, transparent 75%, #e8e8e8 75%),
                                        linear-gradient(-45deg, transparent 75%, #e8e8e8 75%)
                                    `,
                                            backgroundSize: "20px 20px",
                                            backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                                            borderRadius: "8px",
                                            border: "1px solid #d0d0d0"
                                        }}>
                                            <p style={{ fontSize: "13px", fontWeight: "bold", marginBottom: "12px", color: "#555" }}>
                                                ✅ PDF Ready!
                                            </p>
                                            <div style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                gap: "12px",
                                                marginBottom: "12px"
                                            }}>
                                                <Button
                                                    size="s"
                                                    variant="primary"
                                                    onClick={async () => {
                                                        const urlToOpen = pdfBlobUrl || pdfDownloadLink;
                                                        if (!urlToOpen) return;

                                                        // Try multiple methods to open PDF using blob URL
                                                        let opened = false;

                                                        // Method 1: Try window.top.open (top-level window might have permissions)
                                                        try {
                                                            if (window.top && window.top !== window && window.top.open) {
                                                                const newWindow = window.top.open(urlToOpen, '_blank', 'noopener,noreferrer');
                                                                if (newWindow && !newWindow.closed) {
                                                                    opened = true;
                                                                    return;
                                                                }
                                                            }
                                                        } catch (e) {
                                                            console.log("window.top.open blocked:", e);
                                                        }

                                                        // Method 2: Send postMessage to top-level window
                                                        try {
                                                            if (window.top && window.top !== window) {
                                                                window.top.postMessage({
                                                                    type: 'EXPRESS_ADDON_OPEN_PDF',
                                                                    source: 'adobe-express-addon',
                                                                    url: urlToOpen,
                                                                    timestamp: Date.now()
                                                                }, '*');
                                                                // Give it a moment to process
                                                                await new Promise(resolve => setTimeout(resolve, 200));
                                                            }
                                                        } catch (e) {
                                                            console.log("postMessage failed:", e);
                                                        }

                                                        // Method 3: Try direct window.open (will likely fail but worth trying)
                                                        try {
                                                            const newWindow = window.open(urlToOpen, '_blank', 'noopener,noreferrer');
                                                            if (newWindow && !newWindow.closed) {
                                                                opened = true;
                                                                return;
                                                            }
                                                        } catch (e) {
                                                            console.log("window.open blocked:", e);
                                                        }

                                                        // If all methods fail, show message (blob URLs are session-specific and can't be copied)
                                                        alert("⚠️ Automatic opening is blocked by the browser sandbox.\n\nThe PDF is ready but cannot be opened automatically. Please try using the download option instead.");
                                                    }}
                                                    style={{
                                                        backgroundColor: "#4caf50",
                                                        color: "white",
                                                        fontWeight: "bold",
                                                        width: "100%"
                                                    }}
                                                >
                                                    📄 Open in New Tab
                                                </Button>
                                                {pdfDownloadLink && (
                                                    <div style={{
                                                        display: "flex",
                                                        gap: "8px",
                                                        alignItems: "center",
                                                        width: "100%",
                                                        boxSizing: "border-box"
                                                    }}>
                                                        <input
                                                            type="text"
                                                            value={pdfDownloadLink}
                                                            readOnly
                                                            onClick={(e) => (e.target as HTMLInputElement).select()}
                                                            style={{
                                                                flex: "1 1 auto",
                                                                minWidth: 0,
                                                                padding: "8px",
                                                                fontSize: "11px",
                                                                border: "1px solid #ccc",
                                                                borderRadius: "4px",
                                                                fontFamily: "monospace",
                                                                backgroundColor: "white",
                                                                cursor: "text",
                                                                boxSizing: "border-box",
                                                                overflow: "hidden",
                                                                textOverflow: "ellipsis",
                                                                whiteSpace: "nowrap"
                                                            }}
                                                        />
                                                        <Button
                                                            size="s"
                                                            variant="secondary"
                                                            onClick={async () => {
                                                                if (!pdfDownloadLink) return;

                                                                try {
                                                                    await navigator.clipboard.writeText(pdfDownloadLink);
                                                                    alert("✅ Link copied to clipboard!");
                                                                } catch (err) {
                                                                    // Fallback: select the input text
                                                                    const inputs = document.querySelectorAll('input[type="text"]');
                                                                    const pdfInput = Array.from(inputs).find((input: any) =>
                                                                        input.value === pdfDownloadLink
                                                                    ) as HTMLInputElement;
                                                                    if (pdfInput) {
                                                                        pdfInput.select();
                                                                        pdfInput.setSelectionRange(0, pdfDownloadLink.length);
                                                                        try {
                                                                            document.execCommand('copy');
                                                                            alert("✅ Link copied to clipboard!");
                                                                        } catch (e) {
                                                                            alert("⚠️ Please manually select and copy the link.");
                                                                        }
                                                                    }
                                                                }
                                                            }}
                                                            style={{
                                                                whiteSpace: "nowrap",
                                                                flexShrink: 0,
                                                                minWidth: "fit-content"
                                                            }}
                                                        >
                                                            📋 Copy
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                            <Button
                                                size="s"
                                                variant="secondary"
                                                onClick={() => {
                                                    if (pdfBlobUrl) {
                                                        URL.revokeObjectURL(pdfBlobUrl);
                                                        setPdfBlobUrl(null);
                                                    }
                                                    setPdfDownloadLink(null);
                                                }}
                                                style={{ marginTop: "8px", width: "100%" }}
                                            >
                                                Close
                                            </Button>
                                        </div>
                                    )}

                                    {!pdfDownloadLink && (
                                        <Button
                                            size="m"
                                            variant="secondary"
                                            onClick={() => setShowExportPanel(!showExportPanel)}
                                            style={{ width: "100%" }}
                                        >
                                            {showExportPanel ? "❌ Hide Export Options" : "📥 Download Brand Kit"}
                                        </Button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* Source Image Modal */}
                {showSourceImageModal && uploadedImageDataUrl && (
                    <div style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                    }} onClick={() => setShowSourceImageModal(false)}>
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            padding: "20px",
                            maxWidth: "90%",
                            maxHeight: "90vh",
                            overflowY: "auto",
                            boxShadow: "0 8px 16px rgba(0,0,0,0.2)",
                            display: "flex",
                            flexDirection: "column",
                        }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "bold" }}>
                                    📷 Source Image
                                </h3>
                                <button
                                    onClick={() => setShowSourceImageModal(false)}
                                    style={{
                                        background: "none",
                                        border: "none",
                                        fontSize: "24px",
                                        cursor: "pointer",
                                        padding: "0",
                                        width: "28px",
                                        height: "28px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#666"
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                            {uploadedFileName && (
                                <p style={{ fontSize: "12px", color: "#666", marginBottom: "12px" }}>
                                    {uploadedFileName}
                                </p>
                            )}
                            <div style={{
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                maxWidth: "100%",
                                overflow: "auto"
                            }}>
                                <img
                                    src={uploadedImageDataUrl}
                                    alt="Source image"
                                    style={{
                                        maxWidth: "100%",
                                        maxHeight: "70vh",
                                        objectFit: "contain",
                                        borderRadius: "4px",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {state === "exporting" && (
                    <div>
                        <p>Preparing your brand kit...</p>
                        <p style={{ fontSize: "12px", color: "#666", marginTop: "8px" }}>
                            Generating export file...
                        </p>
                    </div>
                )}


                {/* Save Brand Kit Modal */}
                {showSaveModal && (
                    <div style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                    }} onClick={() => {
                        setShowSaveModal(false);
                        setSaveKitName("");
                    }}>
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            padding: "20px",
                            maxWidth: "400px",
                            width: "90%",
                            boxShadow: "0 8px 16px rgba(0,0,0,0.2)",
                        }} onClick={(e) => e.stopPropagation()}>
                            <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "bold" }}>
                                💾 Save Brand Kit
                            </h3>
                            <p style={{ fontSize: "12px", color: "#666", marginBottom: "12px" }}>
                                Enter a name for this brand kit:
                            </p>
                            <input
                                type="text"
                                value={saveKitName}
                                onChange={(e) => setSaveKitName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleConfirmSave();
                                    } else if (e.key === "Escape") {
                                        setShowSaveModal(false);
                                        setSaveKitName("");
                                    }
                                }}
                                autoFocus
                                style={{
                                    width: "100%",
                                    padding: "8px",
                                    fontSize: "12px",
                                    border: "1px solid #ccc",
                                    borderRadius: "4px",
                                    marginBottom: "16px",
                                    boxSizing: "border-box",
                                }}
                                placeholder="Brand Kit Name"
                            />
                            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                                <Button
                                    size="s"
                                    variant="secondary"
                                    onClick={() => {
                                        setShowSaveModal(false);
                                        setSaveKitName("");
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    size="s"
                                    variant="primary"
                                    onClick={handleConfirmSave}
                                    disabled={!saveKitName.trim()}
                                >
                                    Save
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Saved Brand Kits Modal */}
                {showSavedKitsModal && (
                    <div style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000,
                    }} onClick={() => setShowSavedKitsModal(false)}>
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            padding: "20px",
                            maxWidth: "600px",
                            width: "90%",
                            maxHeight: "80vh",
                            overflowY: "auto",
                            boxShadow: "0 8px 16px rgba(0,0,0,0.2)",
                        }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "bold" }}>
                                    📚 Saved Brand Kits ({savedBrandKits.length})
                                </h3>
                                <button
                                    onClick={() => setShowSavedKitsModal(false)}
                                    style={{
                                        background: "none",
                                        border: "none",
                                        fontSize: "20px",
                                        cursor: "pointer",
                                        padding: "0",
                                        width: "24px",
                                        height: "24px",
                                    }}
                                >
                                    ×
                                </button>
                            </div>

                            {savedBrandKits.length === 0 ? (
                                <p style={{ fontSize: "12px", color: "#666", textAlign: "center", padding: "20px" }}>
                                    No saved brand kits yet. Generate and save a brand kit to see it here.
                                </p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                    {savedBrandKits.map((savedKit) => (
                                        <div
                                            key={savedKit.id}
                                            style={{
                                                padding: "12px",
                                                border: "1px solid #e0e0e0",
                                                borderRadius: "8px",
                                                backgroundColor: "#f9f9f9",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                                                <div style={{ flex: 1 }}>
                                                    <p style={{ fontSize: "13px", fontWeight: "bold", margin: "0 0 4px 0" }}>
                                                        {savedKit.name}
                                                    </p>
                                                    <p style={{ fontSize: "11px", color: "#666", margin: "0 0 4px 0" }}>
                                                        Saved: {new Date(savedKit.createdAt).toLocaleString()}
                                                    </p>
                                                    {savedKit.sourceFileName && (
                                                        <p style={{ fontSize: "11px", color: "#999", margin: 0 }}>
                                                            Source: {savedKit.sourceFileName}
                                                        </p>
                                                    )}
                                                    <div style={{ fontSize: "11px", color: "#666", marginTop: "8px" }}>
                                                        <span>Colors: {savedKit.brandKit.colors.primary.length + savedKit.brandKit.colors.secondary.length + savedKit.brandKit.colors.accent.length}</span>
                                                        {" | "}
                                                        <span>Typography: {savedKit.brandKit.typography.length}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                                                <Button
                                                    size="s"
                                                    variant="primary"
                                                    onClick={() => handleLoadSavedBrandKit(savedKit)}
                                                    disabled={isLoadingSavedKit}
                                                >
                                                    {isLoadingSavedKit ? "Loading..." : "📂 Open"}
                                                </Button>
                                                <Button
                                                    size="s"
                                                    variant="secondary"
                                                    onClick={() => handleDeleteSavedBrandKit(savedKit.id, savedKit.name)}
                                                >
                                                    🗑️ Delete
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Theme>
    );
};

export default App;
