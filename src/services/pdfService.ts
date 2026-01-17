/**
 * PDF Generation Service for Brand Usage Guidelines
 */

import { jsPDF } from "jspdf";
import { BrandKit, BrandColor } from "../models/BrandKit";
import { generateGuidelines } from "./brandKitService";

/**
 * Generate and download Brand Usage Guidelines PDF
 */
export async function generateBrandGuidelinesPDF(brandKit: BrandKit, fileName: string = "brand-guidelines.pdf"): Promise<Blob> {
    console.log("generateBrandGuidelinesPDF called with brandKit:", brandKit);

    try {
        console.log("Initializing jsPDF...");
        console.log("jsPDF available?", typeof jsPDF !== "undefined", jsPDF);

        if (typeof jsPDF === "undefined") {
            throw new Error("jsPDF is not defined. Check if jspdf package is installed.");
        }

        // Create PDF in landscape orientation (PowerPoint/presentation style)
        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'pt',
            format: [792, 612] // 11" x 8.5" in points (standard presentation size)
        });
        console.log("jsPDF instance created successfully");
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;
        const margin = 40; // Increased margin for all 4 sides
        const padding = 15; // Internal padding for content areas
        const maxWidth = pageWidth - 2 * margin;
        let yPos = margin;

        // === FIRST PAGE: ABOUT BRANDCAP.AI ===
        // Background rectangle with maroon color
        doc.setFillColor(128, 0, 32); // Maroon color #800020
        doc.rect(0, 0, pageWidth, pageHeight, "F");

        // Add subtle gradient effect with lighter maroon
        doc.setFillColor(140, 20, 45); // Slightly lighter maroon
        doc.rect(0, 0, pageWidth, pageHeight * 0.3, "F");

        // White content area in center
        const contentMargin = 80;
        const contentWidth = pageWidth - 2 * contentMargin;
        const aboutPageContentHeight = pageHeight - 2 * contentMargin;
        const contentX = contentMargin;
        const contentY = contentMargin;

        // White rounded rectangle background for content (simulated with white fill)
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(2);
        doc.roundedRect(contentX, contentY, contentWidth, aboutPageContentHeight, 15, 15, "FD");

        // Add-on name: BrandCap.ai - Large and prominent (centered in content area)
        yPos = contentY + 80; // Positioned near top of content area
        doc.setFontSize(56); // Increased from 48 for more impact
        doc.setFont("helvetica", "bold");
        doc.setTextColor(128, 0, 32); // Maroon color
        doc.text("BrandCap.ai", pageWidth / 2, yPos, { align: 'center' });

        // Description text - Clear and informative with better readability
        yPos += 60; // Increased spacing after title
        doc.setFontSize(15); // Reduced from 18 for more compact text
        doc.setFont("helvetica", "normal");
        doc.setTextColor(60, 60, 60);

        const description = [
            "Create your brand kit from screenshots. We extract colors, typography & design",
            "elements to build a complete brand guide. Get AI-generated templates, real-time",
            "color & font suggestions, and export to PDF.",
            "",
            "Transform any screenshot into a comprehensive brand guideline document.",
            "Perfect for designers, marketers, and brand managers."
        ];

        description.forEach((line, index) => {
            if (line === "") {
                yPos += 30; // Increased spacing between paragraphs from 16 to 30
            } else {
                doc.text(line, pageWidth / 2, yPos, { align: 'center' });
                yPos += 24; // Adjusted line spacing for smaller font
            }
        });

        // Decorative elements - Maroon accents
        doc.setFillColor(128, 0, 32);
        doc.setDrawColor(128, 0, 32);
        doc.setLineWidth(3);

        // Left accent line
        doc.line(contentX + 30, contentY + aboutPageContentHeight - 40, contentX + 100, contentY + aboutPageContentHeight - 40);
        // Right accent line
        doc.line(pageWidth - contentMargin - 100, contentY + aboutPageContentHeight - 40, pageWidth - contentMargin - 30, contentY + aboutPageContentHeight - 40);

        // Footer text
        doc.setFontSize(12);
        doc.setFont("helvetica", "italic");
        doc.setTextColor(120, 120, 120);
        doc.text("Powered by AI • Adobe Express Add-on", pageWidth / 2, contentY + aboutPageContentHeight - 15, { align: 'center' });

        // Reset text color to black for subsequent pages
        doc.setTextColor(0, 0, 0);



        // Color Palette - Start on new page
        doc.addPage();

        // Calculate positions based on page percentages (with margins)
        const headingTop = margin + (pageHeight - 2 * margin) * 0.10; // Top 10% of content area
        const descriptionTop = margin + (pageHeight - 2 * margin) * 0.30; // Next 20% (10% + 20%)
        const contentTop = margin + (pageHeight - 2 * margin) * 0.30; // Content starts at 30%
        const colorsContentHeight = (pageHeight - 2 * margin) * 0.70; // Remaining 70% for content
        const contentBottom = pageHeight - margin; // Bottom margin

        // Large section heading - Top 10% of page (centered vertically in that 10%)
        const headingY = margin + (headingTop - margin) / 2; // Center in the top 10% (with margins)
        doc.setFontSize(36);
        doc.setFont("helvetica", "bold");
        doc.text("COLORS", margin + padding, headingY);

        // Descriptive text about color palette - Next 20% of page (with margins)
        // Center the description in the 20% area (from 10% to 30%)
        const descriptionAreaStart = margin + (pageHeight - 2 * margin) * 0.10;
        const descriptionAreaHeight = (pageHeight - 2 * margin) * 0.20;
        const descriptionY = descriptionAreaStart + (descriptionAreaHeight / 3); // Position in upper third of description area
        doc.setFontSize(19);
        doc.setFont("helvetica", "normal");
        const colorDescription = "The color palette captures the brand's essence through carefully selected hues. Each color serves a specific purpose in maintaining visual consistency and brand identity.";
        const descLines = doc.splitTextToSize(colorDescription, maxWidth - 2 * padding);
        doc.text(descLines, margin + padding, descriptionY);

        // Content starts at 30% of page (after heading and description)
        yPos = contentTop + 25; // Add spacing after description area

        // Horizontal rectangle swatch parameters - increased by 25%
        const swatchWidth = 75; // Horizontal rectangle (wider) - 60 * 1.25
        const swatchHeight = 50; // Height of swatch - 40 * 1.25
        const swatchGap = 19; // Gap between swatches - 15 * 1.25
        const hexGap = 18; // Gap between swatch and hex code - significantly increased to prevent overlap
        const usageGap = 10; // Gap between hex and usage text - increased
        const hexFontSize = 14; // Larger hex font
        const usageFontSize = 12; // Larger usage font
        const estimatedUsageHeight = 20; // Max 2 lines of usage text - increased for larger font
        const rowHeight = swatchHeight + hexGap + hexFontSize + usageGap + estimatedUsageHeight + 15; // More spacing to prevent overlap
        const groupHeadingHeight = 20; // Increased
        const groupSpacing = 25; // Increased spacing between groups

        // Helper function to render color group with vertical rectangles
        // Returns: { endY, endX, usedWidth, usedHeight }
        const renderColorGroup = (colors: BrandColor[], groupName: string, defaultUsage: string, startX: number, startY: number, availableWidth: number) => {
            if (colors.length === 0) return { endY: startY, endX: startX, usedWidth: 0, usedHeight: 0 };

            let currentX = startX;
            let currentY = startY;

            // Group heading - much larger
            doc.setFontSize(24); // Increased significantly
            doc.setFont("helvetica", "bold");
            doc.text(groupName, currentX, currentY);
            currentY += groupHeadingHeight + 8; // Extra spacing after heading

            // Calculate how many columns fit in available width
            const colsPerRow = Math.floor((availableWidth + swatchGap) / (swatchWidth + swatchGap));
            const cols = Math.min(colsPerRow, 6); // Max 6 columns for better spacing

            if (cols === 0) {
                // Not enough space, return current position
                return { endY: currentY, endX: currentX, usedWidth: 0, usedHeight: groupHeadingHeight };
            }

            // Render colors in horizontal rows
            let maxY = currentY;
            colors.forEach((color, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);

                // Calculate position
                const xPos = currentX + col * (swatchWidth + swatchGap);
                const yPosForSwatch = currentY + row * rowHeight;

                // Draw horizontal rectangle swatch (wider than tall)
                doc.setFillColor(color.rgb.red * 255, color.rgb.green * 255, color.rgb.blue * 255);
                doc.rect(xPos, yPosForSwatch, swatchWidth, swatchHeight, "F");

                // Draw border for better visibility (especially for white/light colors)
                doc.setDrawColor(200, 200, 200);
                doc.setLineWidth(0.5);
                doc.rect(xPos, yPosForSwatch, swatchWidth, swatchHeight, "S");

                // Hex code below swatch - centered, much larger font
                doc.setFontSize(hexFontSize);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(0, 0, 0);
                const centerX = xPos + swatchWidth / 2;
                // Position hex code with proper spacing from swatch (no overlap)
                const hexY = yPosForSwatch + swatchHeight + hexGap;
                doc.text(color.hex.toUpperCase(), centerX, hexY, { align: 'center' });

                // Usage text below hex code - much larger, more readable
                doc.setFontSize(usageFontSize);
                doc.setFont("helvetica", "normal");
                doc.setTextColor(0, 0, 0);
                const usageText = color.usage || defaultUsage;
                // Shorten usage text to be more concise like reference
                const shortUsage = usageText.length > 40 ? usageText.substring(0, 37) + '...' : usageText;
                const usageLines = doc.splitTextToSize(shortUsage, swatchWidth);
                // Position usage text with proper spacing from hex code (no overlap)
                const usageStartY = hexY + hexFontSize + usageGap; // Proper spacing after hex code
                usageLines.forEach((line: string, lineIdx: number) => {
                    doc.text(line, centerX, usageStartY + (lineIdx * (usageFontSize + 2)), { align: 'center' }); // Line spacing based on font size
                });

                // Track maximum Y position - account for all text properly with no overlap
                const itemEndY = usageStartY + (usageLines.length * (usageFontSize + 2)) + 8;
                if (itemEndY > maxY) {
                    maxY = itemEndY;
                }
            });

            // Calculate dimensions used
            const totalRows = Math.ceil(colors.length / cols);
            const usedHeight = maxY - startY + groupSpacing;
            const usedWidth = Math.min(colors.length, cols) * (swatchWidth + swatchGap) - swatchGap;

            return {
                endY: maxY + groupSpacing,
                endX: currentX + usedWidth,
                usedWidth: usedWidth,
                usedHeight: usedHeight
            };
        };

        // Helper function to estimate group height
        const estimateGroupHeight = (colorCount: number, availableWidth: number) => {
            const cols = Math.min(Math.floor((availableWidth + swatchGap) / (swatchWidth + swatchGap)), 6);
            if (cols === 0) return 0;
            const rows = Math.ceil(colorCount / cols);
            return groupHeadingHeight + rows * rowHeight + groupSpacing;
        };

        // Define all color groups to render - order: Primary, Secondary, Neutral, Accent
        const colorGroups: Array<{ colors: BrandColor[]; name: string; usage: string }> = [];
        if (brandKit.colors.primary.length > 0) {
            colorGroups.push({
                colors: brandKit.colors.primary,
                name: "Primary Colors",
                usage: "Primary brand elements, headlines, key CTAs"
            });
        }
        if (brandKit.colors.secondary.length > 0) {
            colorGroups.push({
                colors: brandKit.colors.secondary,
                name: "Secondary Colors",
                usage: "Supporting elements, secondary information"
            });
        }
        if (brandKit.colors.neutral && brandKit.colors.neutral.length > 0) {
            colorGroups.push({
                colors: brandKit.colors.neutral,
                name: "Neutral Colors",
                usage: "Backgrounds, borders, and neutral elements"
            });
        }
        if (brandKit.colors.accent.length > 0) {
            colorGroups.push({
                colors: brandKit.colors.accent,
                name: "Accent Colors",
                usage: "Highlights and emphasis (use sparingly)"
            });
        }

        // Layout parameters - adjusted for landscape orientation (with padding)
        let currentY = yPos;
        const columnGap = 15; // Gap between left and right columns
        const leftColumnWidth = (pageWidth - 2 * margin - 2 * padding - columnGap) / 2;
        const rightColumnWidth = (pageWidth - 2 * margin - 2 * padding - columnGap) / 2;
        const rightColumnStartX = margin + padding + leftColumnWidth + columnGap;

        // Render in 2x2 grid format: Primary & Secondary on top row, Neutral & Accent on bottom row
        if (colorGroups.length >= 1) {
            // Top row - Left: Primary Colors
            const primaryGroup = colorGroups[0];
            const primaryResult = renderColorGroup(
                primaryGroup.colors,
                primaryGroup.name,
                primaryGroup.usage,
                margin + padding,
                currentY,
                leftColumnWidth
            );

            // Top row - Right: Secondary Colors (if exists)
            if (colorGroups.length >= 2) {
                const secondaryGroup = colorGroups[1];
                const secondaryResult = renderColorGroup(
                    secondaryGroup.colors,
                    secondaryGroup.name,
                    secondaryGroup.usage,
                    rightColumnStartX,
                    currentY,
                    rightColumnWidth
                );

                // Move to bottom row - use max Y from top row
                currentY = Math.max(primaryResult.endY, secondaryResult.endY);
            } else {
                currentY = primaryResult.endY;
            }

            // Bottom row - Left: Neutral Colors (if exists)
            if (colorGroups.length >= 3) {
                const neutralGroup = colorGroups[2];
                const neutralResult = renderColorGroup(
                    neutralGroup.colors,
                    neutralGroup.name,
                    neutralGroup.usage,
                    margin + padding,
                    currentY,
                    leftColumnWidth
                );

                // Bottom row - Right: Accent Colors (if exists)
                if (colorGroups.length >= 4) {
                    const accentGroup = colorGroups[3];
                    const accentResult = renderColorGroup(
                        accentGroup.colors,
                        accentGroup.name,
                        accentGroup.usage,
                        rightColumnStartX,
                        currentY,
                        rightColumnWidth
                    );

                    // Use max Y from bottom row
                    currentY = Math.max(neutralResult.endY, accentResult.endY);
                } else {
                    currentY = neutralResult.endY;
                }
            }
        }

        yPos = currentY;

        // Typography - Start on new page
        if (brandKit.typography.length > 0) {
            doc.addPage();

            // Calculate positions based on page percentages (same as Colors page, with margins)
            const typoHeadingTop = margin + (pageHeight - 2 * margin) * 0.10; // Top 10% of content area
            const typoDescriptionTop = margin + (pageHeight - 2 * margin) * 0.30; // Next 20% (10% + 20%)
            const typoContentTop = margin + (pageHeight - 2 * margin) * 0.30; // Content starts at 30%
            const typoContentBottom = pageHeight - margin; // Bottom margin

            // Large section heading - Top 10% of page (same style as Colors, with margins)
            const typoHeadingY = margin + (typoHeadingTop - margin) / 2; // Center in the top 10%
            doc.setFontSize(36);
            doc.setFont("helvetica", "bold");
            doc.text("TYPOGRAPHY", margin + padding, typoHeadingY);

            // Descriptive text about typography - Next 20% of page (same style as Colors)
            const typoDescriptionAreaStart = margin + (pageHeight - 2 * margin) * 0.10;
            const typoDescriptionAreaHeight = (pageHeight - 2 * margin) * 0.20;
            const typoDescriptionY = typoDescriptionAreaStart + (typoDescriptionAreaHeight / 3);
            doc.setFontSize(19);
            doc.setFont("helvetica", "normal");
            const typographyDescription = "The typography system defines the fonts used throughout the brand. Each font serves a specific purpose in maintaining visual consistency and brand identity.";
            const typoDescLines = doc.splitTextToSize(typographyDescription, maxWidth - 2 * padding);
            doc.text(typoDescLines, margin + padding, typoDescriptionY);

            // Content starts at 30% of page
            yPos = typoContentTop + 25;

            // Get up to 4 typography entries (for 4 blocks)
            const typographyEntries = brandKit.typography.slice(0, 4);

            // Layout parameters for typography blocks (with padding)
            const blockWidth = (pageWidth - 2 * margin - 2 * padding - 30) / 2; // 2 columns with gap
            const blockGap = 15;
            const blockHeight = 170; // Reduced height to prevent overflow with padding
            const rightColumnStartX = margin + padding + blockWidth + blockGap;
            const blockPadding = 12; // Reduced padding
            const rowGap = 20; // Reduced gap between rows

            // Render typography blocks in 2x2 grid
            typographyEntries.forEach((type, index) => {
                const row = Math.floor(index / 2);
                const col = index % 2;
                const blockX = col === 0 ? margin + padding : rightColumnStartX;
                const blockY = yPos + row * (blockHeight + rowGap);

                // Draw block background (light grey rectangle)
                doc.setFillColor(245, 245, 245);
                doc.setDrawColor(220, 220, 220);
                doc.setLineWidth(0.5);
                doc.rect(blockX, blockY, blockWidth, blockHeight, "FD");

                // Large "Aa" example at the top left (like reference) - adjusted for smaller block
                doc.setFontSize(50); // Slightly reduced
                doc.setFont("helvetica", "normal");
                doc.setTextColor(0, 0, 0);
                const largeExampleY = blockY + blockPadding + 30; // Reduced spacing
                doc.text("Aa", blockX + blockPadding, largeExampleY);

                // Font name below the large example
                doc.setFontSize(18);
                doc.setFont("helvetica", "bold");
                const fontName = type.fontFamily || "Font Name";
                const fontNameY = largeExampleY + 22; // Reduced spacing
                doc.text(fontName, blockX + blockPadding, fontNameY);

                // Character set on the right side (like reference) - larger size and better spacing
                const charSetX = blockX + blockWidth / 2 + 5;
                const charSetY = blockY + blockPadding + 12; // Reduced spacing

                // Uppercase and Lowercase alphabet - increased size and spacing
                doc.setFontSize(14); // Increased from 11
                doc.setFont("helvetica", "bold"); // Make it bold like reference
                const alphabet = "Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz";
                const alphabetLines = doc.splitTextToSize(alphabet, blockWidth / 2 - 10);
                alphabetLines.forEach((line: string, lineIdx: number) => {
                    doc.text(line, charSetX, charSetY + (lineIdx * 12), { align: 'left' }); // Increased spacing from 7 to 12
                });

                // Numbers - increased size and spacing
                const numbersY = charSetY + alphabetLines.length * 12 + 12; // Increased spacing
                doc.text("0123456789", charSetX, numbersY, { align: 'left' });

                // Special characters - increased size and spacing
                const specialCharsY = numbersY + 15; // Increased spacing
                doc.text("!@#$%^&*()", charSetX, specialCharsY, { align: 'left' });

                // Font size information above weights (from add-on data) - adjusted for smaller block
                const fontSizeY = blockY + blockHeight - 40; // Adjusted position
                if (type.fontSize) {
                    doc.setFontSize(12); // Font size for the size display
                    doc.setFont("helvetica", "normal");
                    doc.text(`Size: ${type.fontSize}pt`, blockX + blockPadding, fontSizeY, { align: 'left' });
                }

                // Weights section at the bottom (like reference) - increased font size
                const weightsY = blockY + blockHeight - 22; // Adjusted position
                doc.setFontSize(14); // Increased from 10
                doc.setFont("helvetica", "bold"); // Make it bold like reference

                // Map fontWeight to display format
                const weightMap: { [key: string]: string } = {
                    'light': 'Light',
                    'regular': 'Regular',
                    'medium': 'Medium',
                    'bold': 'Bold',
                    'black': 'Black'
                };

                // Format weights like reference: "Weights : Regular / Bold"
                const weightDisplay = weightMap[type.fontWeight] || type.fontWeight;
                const weightText = `Weights : ${weightDisplay}`;
                doc.text(weightText, blockX + blockPadding, weightsY, { align: 'left' });
            });

            // Update yPos for next section
            const totalRows = Math.ceil(typographyEntries.length / 2);
            yPos = yPos + totalRows * (blockHeight + rowGap);
        }

        // Contrast Rules & Spacing System - Combined on one page
        doc.addPage();

        // Calculate positions based on page percentages (same as Colors and Typography pages, with margins)
        const designHeadingTop = margin + (pageHeight - 2 * margin) * 0.10; // Top 10% of content area
        const designDescriptionTop = margin + (pageHeight - 2 * margin) * 0.30; // Next 20% (10% + 20%)
        const designContentTop = margin + (pageHeight - 2 * margin) * 0.30; // Content starts at 30%

        // Large section heading - Top 10% of page (with margins)
        const designHeadingY = margin + (designHeadingTop - margin) / 2;
        doc.setFontSize(36);
        doc.setFont("helvetica", "bold");
        doc.text("DESIGN SYSTEM", margin + padding, designHeadingY);

        // Descriptive text - Next 20% of page (with margins)
        const designDescriptionAreaStart = margin + (pageHeight - 2 * margin) * 0.10;
        const designDescriptionAreaHeight = (pageHeight - 2 * margin) * 0.20;
        const designDescriptionY = designDescriptionAreaStart + (designDescriptionAreaHeight / 3);
        doc.setFontSize(19);
        doc.setFont("helvetica", "normal");
        const designDescription = "The design system includes contrast rules for accessibility and spacing guidelines for consistent layouts throughout the brand.";
        const designDescLines = doc.splitTextToSize(designDescription, maxWidth - 2 * padding);
        doc.text(designDescLines, margin + padding, designDescriptionY);

        // Content starts at 30% of page
        yPos = designContentTop + 25;

        // Layout parameters for two-column layout (with padding)
        const designColumnGap = 20;
        const designLeftColumnWidth = (pageWidth - 2 * margin - 2 * padding - designColumnGap) / 2;
        const designRightColumnWidth = (pageWidth - 2 * margin - 2 * padding - designColumnGap) / 2;
        const designRightColumnStartX = margin + padding + designLeftColumnWidth + designColumnGap;

        // Helper function to convert hex to RGB
        const hexToRgb = (hex: string) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        };

        // Left Column: Contrast Rules (with padding)
        if (brandKit.contrastRules && brandKit.contrastRules.length > 0) {
            let contrastY = yPos;

            // Section heading
            doc.setFontSize(20);
            doc.setFont("helvetica", "bold");
            doc.text("Contrast Rules", margin + padding, contrastY);
            contrastY += 25;

            doc.setFontSize(15); // Increased from 13
            doc.setFont("helvetica", "normal");
            doc.text("WCAG accessibility standards:", margin + padding, contrastY);
            contrastY += 20; // Increased spacing

            // Render contrast rules
            brandKit.contrastRules.slice(0, 4).forEach((rule, index) => {
                if (contrastY > pageHeight - margin - 100) return; // Don't overflow

                // Color swatches side by side - even larger size
                const swatchSize = 65; // Increased from 45
                const swatchGap = 18; // Increased from 12
                const swatchY = contrastY;

                // Foreground color swatch (with padding)
                const fgRgb = hexToRgb(rule.colorPair.foreground);
                if (fgRgb) {
                    doc.setFillColor(fgRgb.r, fgRgb.g, fgRgb.b);
                    doc.rect(margin + padding, swatchY, swatchSize, swatchSize, "F");
                    doc.setDrawColor(200, 200, 200);
                    doc.setLineWidth(0.7);
                    doc.rect(margin + padding, swatchY, swatchSize, swatchSize, "S");
                }

                // "on" text - even larger font (with padding)
                doc.setFontSize(18); // Increased from 14
                doc.setFont("helvetica", "normal");
                doc.text("on", margin + padding + swatchSize + swatchGap, swatchY + swatchSize / 2 + 5);

                // Background color swatch (with padding)
                const bgRgb = hexToRgb(rule.colorPair.background);
                if (bgRgb) {
                    doc.setFillColor(bgRgb.r, bgRgb.g, bgRgb.b);
                    doc.rect(margin + padding + swatchSize + swatchGap + 25, swatchY, swatchSize, swatchSize, "F");
                    doc.setDrawColor(200, 200, 200);
                    doc.setLineWidth(0.7);
                    doc.rect(margin + padding + swatchSize + swatchGap + 25, swatchY, swatchSize, swatchSize, "S");
                }

                // Rule details - even larger fonts (with padding)
                const detailsX = margin + padding;
                const detailsY = swatchY + swatchSize + 18; // Increased spacing
                doc.setFontSize(15); // Increased from 12
                doc.setFont("helvetica", "normal");
                doc.text(`${rule.colorPair.foreground} on ${rule.colorPair.background}`, detailsX, detailsY);

                doc.setFontSize(13); // Increased from 11
                doc.text(`Ratio: ${rule.ratio}:1 | Level: ${rule.level}`, detailsX, detailsY + 16); // Increased spacing

                contrastY += swatchSize + 55; // Increased spacing between rules
            });
        }

        // Right Column: Spacing System (with padding)
        let spacingY = yPos;

        // Section heading
        doc.setFontSize(20);
        doc.setFont("helvetica", "bold");
        doc.text("Spacing System", designRightColumnStartX, spacingY);
        spacingY += 20;

        // Spacing values in styled boxes
        const spacingBoxHeight = 50;
        const spacingBoxGap = 12;
        const spacingValues = [
            { label: "Base Unit", value: `${brandKit.spacing.baseUnit}px`, description: "Foundation for all spacing" },
            { label: "Section Gap", value: `${brandKit.spacing.sectionGap}px`, description: "Between major sections" },
            { label: "Paragraph Gap", value: `${brandKit.spacing.paragraphGap}px`, description: "Between paragraphs" },
            { label: "Element Padding", value: `${brandKit.spacing.elementPadding}px`, description: "Around elements" }
        ];

        spacingValues.forEach((spacing, index) => {
            if (spacingY > pageHeight - margin - 60) return; // Don't overflow

            const boxY = spacingY;

            // Draw box background
            doc.setFillColor(250, 250, 250);
            doc.setDrawColor(220, 220, 220);
            doc.setLineWidth(0.5);
            doc.rect(designRightColumnStartX, boxY, designRightColumnWidth - 10, spacingBoxHeight, "FD");

            // Label
            doc.setFontSize(12);
            doc.setFont("helvetica", "bold");
            doc.text(spacing.label, designRightColumnStartX + 10, boxY + 12);

            // Value
            doc.setFontSize(18);
            doc.setFont("helvetica", "bold");
            doc.text(spacing.value, designRightColumnStartX + 10, boxY + 30);

            // Description
            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(100, 100, 100);
            doc.text(spacing.description, designRightColumnStartX + 10, boxY + 42);
            doc.setTextColor(0, 0, 0); // Reset color

            spacingY += spacingBoxHeight + spacingBoxGap;
        });

        // Note at bottom
        doc.setFontSize(10);
        doc.setFont("helvetica", "italic");
        doc.setTextColor(120, 120, 120);
        doc.text("Use multiples of the base unit for consistent spacing.", designRightColumnStartX, spacingY + 5);
        doc.setTextColor(0, 0, 0); // Reset color

        yPos = Math.max(yPos + 200, spacingY + 30); // Update yPos for next section

        // Logo section removed - feature no longer supported

        // Graphics section removed - feature no longer supported

        // Contrast Rules is now combined with Spacing System above

        // Communication Style - Start on new page
        if (brandKit.communicationStyle) {
            doc.addPage();
            yPos = margin;

            doc.setFontSize(12);
            doc.setFont("helvetica", "italic");
            doc.text("Communication Style (Inferred)", margin, yPos);
            yPos += 8;

            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            doc.text("These communication rules are inferred from brand materials and used", margin + 5, yPos);
            yPos += 5;
            doc.text("for AI-generated content to maintain brand consistency.", margin + 5, yPos);
            yPos += 8;

            doc.setFontSize(10);
            doc.text(`Formality: ${brandKit.communicationStyle.formality}`, margin + 5, yPos);
            yPos += 6;
            doc.text(`Language Style: ${brandKit.communicationStyle.languageStyle}`, margin + 5, yPos);
            yPos += 6;
            doc.text(`Audience Type: ${brandKit.communicationStyle.audienceType}`, margin + 5, yPos);
            yPos += 6;
            doc.text(`CTA Style: ${brandKit.communicationStyle.ctaStyle}`, margin + 5, yPos);
            yPos += 6;
            doc.text(`Communication Approach: ${brandKit.communicationStyle.communicationApproach}`, margin + 5, yPos);
        }

        // Brand Templates Section - Start on new page
        if (brandKit.layoutTemplates && brandKit.layoutTemplates.length > 0) {
            doc.addPage();
            yPos = margin;

            // Section Title
            doc.setFontSize(24);
            doc.setFont("helvetica", "bold");
            doc.text("BRAND TEMPLATES", margin + padding, yPos);
            yPos += 20;

            // Section Introduction
            doc.setFontSize(11);
            doc.setFont("helvetica", "normal");
            const introText = "Generated brand templates showcase how to use the brand kit elements together in professional designs. Use these as starting points for marketing materials, presentations, and digital content.";
            const introLines = doc.splitTextToSize(introText, maxWidth - 2 * padding);
            introLines.forEach((line: string) => {
                doc.text(line, margin + padding, yPos);
                yPos += 10;
            });
            yPos += 15;

            // Display each template
            brandKit.layoutTemplates.forEach((template, index) => {
                // Add separator between templates if not first
                if (index > 0) {
                    if (yPos > pageHeight - 120) {
                        doc.addPage();
                        yPos = margin;
                    } else {
                        yPos += 10;
                        doc.setDrawColor(200, 200, 200);
                        doc.line(margin + padding, yPos, pageWidth - margin - padding, yPos);
                        yPos += 15;
                    }
                }

                // Template name
                if (yPos > pageHeight - 120) {
                    doc.addPage();
                    yPos = margin;
                }

                doc.setFontSize(16);
                doc.setFont("helvetica", "bold");
                doc.text(`Template ${index + 1}: ${template.name}`, margin + padding, yPos);
                yPos += 12;

                // Template usage/description
                if (template.usage) {
                    doc.setFontSize(10);
                    doc.setFont("helvetica", "normal");
                    const usageLines = doc.splitTextToSize(template.usage, maxWidth - 2 * padding);
                    usageLines.forEach((line: string) => {
                        if (yPos > pageHeight - 120) {
                            doc.addPage();
                            yPos = margin;
                        }
                        doc.text(line, margin + padding, yPos);
                        yPos += 8;
                    });
                    yPos += 8;
                }

                // Add template image if available
                if (template.example) {
                    try {
                        const imgData = `data:image/png;base64,${template.example}`;

                        // Calculate image dimensions to fit page while maintaining aspect ratio
                        const maxImgWidth = pageWidth - 2 * margin - 2 * padding;
                        const maxImgHeight = pageHeight - yPos - 40; // Leave space for footer

                        // Use a larger size for template preview to show more detail (landscape format allows more width)
                        let templateImgWidth = maxImgWidth;
                        let templateImgHeight = Math.min(200, maxImgHeight); // Increased for landscape format

                        // Check if we need a new page for the image
                        if (yPos + templateImgHeight > pageHeight - 30) {
                            doc.addPage();
                            yPos = margin;
                            templateImgHeight = Math.min(200, pageHeight - yPos - 40);
                        }

                        try {
                            doc.addImage(imgData, "PNG", margin + padding, yPos, templateImgWidth, templateImgHeight);
                            yPos += templateImgHeight + 12;
                        } catch (error) {
                            console.error("Error adding template image to PDF:", error);
                            doc.setFontSize(9);
                            doc.setFont("helvetica", "italic");
                            doc.text("(Template image could not be embedded)", margin + padding, yPos);
                            yPos += 10;
                        }
                    } catch (error) {
                        console.error("Error processing template image:", error);
                        doc.setFontSize(9);
                        doc.setFont("helvetica", "italic");
                        doc.text("(Template image could not be processed)", margin + padding, yPos);
                        yPos += 10;
                    }
                }

                yPos += 10;
            });
        }

        // Generate PDF blob
        try {
            console.log("Generating PDF blob...");
            const pdfBlob = doc.output("blob");
            console.log("PDF generated successfully, blob size:", pdfBlob.size);
            return pdfBlob;
        } catch (error) {
            console.error("Error creating PDF blob:", error);
            // Fallback: use arraybuffer if blob fails
            console.log("Trying arraybuffer fallback...");
            const arrayBuffer = doc.output("arraybuffer");
            const blob = new Blob([arrayBuffer], { type: "application/pdf" });
            console.log("Fallback blob created, size:", blob.size);
            return blob;
        }
    } catch (error) {
        console.error("Error in generateBrandGuidelinesPDF:", error);
        throw error;
    }
}
