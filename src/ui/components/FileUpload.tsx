/**
 * File Upload Component for brand kit extraction
 */

import React, { useRef } from "react";
import { Button } from "@swc-react/button";

interface FileUploadProps {
    onFileSelect: (file: File) => void;
    acceptedTypes?: string;
    disabled?: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, acceptedTypes = "image/*", disabled }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onFileSelect(file);
        }
    };

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept={acceptedTypes}
                onChange={handleFileChange}
                style={{ display: "none" }}
                disabled={disabled}
            />
            <div
                onClick={!disabled ? handleClick : undefined}
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "12px",
                    padding: "32px 24px",
                    backgroundColor: disabled ? "#f5f5f5" : "#ffffff",
                    color: disabled ? "#999" : "#333",
                    borderRadius: "20px",
                    border: disabled ? "2px dashed #d0d0d0" : "2px dashed #0066cc",
                    cursor: disabled ? "not-allowed" : "pointer",
                    fontSize: "14px",
                    fontWeight: "500",
                    transition: "all 0.3s ease",
                    userSelect: "none",
                    boxShadow: disabled ? "none" : "0 2px 8px rgba(0, 102, 204, 0.1)",
                    minWidth: "240px",
                    maxWidth: "300px",
                    textAlign: "center"
                }}
                onMouseEnter={(e) => {
                    if (!disabled) {
                        e.currentTarget.style.backgroundColor = "#f0f7ff";
                        e.currentTarget.style.borderColor = "#0052a3";
                        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 102, 204, 0.15)";
                        e.currentTarget.style.transform = "translateY(-2px)";
                    }
                }}
                onMouseLeave={(e) => {
                    if (!disabled) {
                        e.currentTarget.style.backgroundColor = "#ffffff";
                        e.currentTarget.style.borderColor = "#0066cc";
                        e.currentTarget.style.boxShadow = "0 2px 8px rgba(0, 102, 204, 0.1)";
                        e.currentTarget.style.transform = "translateY(0)";
                    }
                }}
            >
                <div style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    backgroundColor: disabled ? "#e8e8e8" : "#e3f2fd",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.3s ease"
                }}>
                    <svg 
                        width="24" 
                        height="24" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke={disabled ? "#999" : "#0066cc"} 
                        strokeWidth="2" 
                        strokeLinecap="round" 
                        strokeLinejoin="round"
                        style={{ flexShrink: 0 }}
                    >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="17 8 12 3 7 8"></polyline>
                        <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
                    <span style={{ 
                        fontSize: "16px", 
                        fontWeight: "600",
                        color: disabled ? "#999" : "#333"
                    }}>
                        Upload Screenshot
                    </span>
                    <span style={{ 
                        fontSize: "12px", 
                        fontWeight: "400",
                        color: disabled ? "#bbb" : "#666"
                    }}>
                        Click to browse or drag and drop
                    </span>
                    <span style={{ 
                        fontSize: "11px", 
                        fontWeight: "400",
                        color: disabled ? "#bbb" : "#999",
                        marginTop: "4px"
                    }}>
                        PNG, JPG, GIF up to 10MB
                    </span>
                </div>
            </div>
        </>
    );
};
