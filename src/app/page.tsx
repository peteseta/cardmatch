"use client";

import Image from "next/image";
import "./landing.css"
import "./fonts.css"
import { useState } from "react";
import { useRouter } from "next/navigation"
import { CircleX } from 'lucide-react';

/** Convert a File to base64 string */
async function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result as string;
            // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
            const base64 = result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

export default function Home() {
    const [dragging, setDragging] = useState(false);
    const [files, setFiles] = useState<File[]>([]);
    const [saving, setSaving] = useState(false);

    const router = useRouter();
        
    const addFiles = (newFiles: File[]) => {
        setFiles((prev) => [...prev, ...newFiles])
    };

    const removeItem = (fileToRemove: File) => {
        setFiles(prev => prev.filter(file => file !== fileToRemove));
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(true);
    };

    const handleDragLeave = () => {
        setDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(false);

        const droppedFiles = Array.from(e.dataTransfer.files);
        addFiles(droppedFiles);
    };
    
    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        if (!e.target.files) return;
        addFiles(Array.from(e.target.files));
    };

    const handleStartSurvey = async () => {
        setSaving(true);
        try {
            // Convert all files to base64 and store in sessionStorage
            const fileData = await Promise.all(
                files.map(async (file) => ({
                    name: file.name,
                    data: await fileToBase64(file),
                }))
            );
            sessionStorage.setItem('uploadedFiles', JSON.stringify(fileData));
            router.push("/survey");
        } catch (error) {
            console.error('Error saving files:', error);
            // Navigate anyway, results page will use defaults
            router.push("/survey");
        }
    };


    return (
        <div className="mainpage-main">
        <style>
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Funnel+Display:wght@300..800&family=Funnel+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&display=swap');
        </style>
        
        {/* Header Bubble */}
        <div className="mainpage-header-bubble">
            <h1 className="mainpage-title funnel-display-400">card<span className="mainpage-title-match funnel-display-700">match</span>.ca</h1>
            <h3 className="mainpage-tagline dm-mono-medium">Find the credit card that&apos;s right for you.</h3>
        </div>

        {/* Upload Bubble */}
        <div className="mainpage-upload-bubble">
            <form action="" method="post">
                <input type="file" id="fileInput" className="mainpage-file-upload-input" multiple onChange={handleInputChange}></input>
                <label htmlFor="fileInput" className="mainpage-file-upload-text dm-mono-heavy">
                    <div className={`mainpage-fileupload-contents ${dragging ? "mainpage-dragging" : ""}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}>
                        Upload your statements here.
                    <img src="/upload.png" alt="Upload"></img>
                    </div></label> 
            </form>

            {files.length > 0 && (
                <div className="mainpage-file-list-start-survey">
                <div className="mainpage-file-list">
                    {files.map((file) => (
                        <div key={files.indexOf(file)} >
                        <div className={`mainpage-file-item-div ${files.indexOf(file) % 2 == 0 ? "first-item" : "second item"}`}>
                            <p className="mainpage-file-item-text dm-mono-light">{file.name}</p>
                            <button className="mainpage-file-item-remove funnel-display-500"
                            onClick={() => removeItem(file)}>
                                <CircleX size={20} />
                            </button>
                            
                        </div>
                        </div>
                    ))}
                </div>

                    <button className="mainpage-start-survey dm-mono-heavy"
                    onClick={handleStartSurvey}
                    disabled={saving}>
                        {saving ? "Saving..." : "Start your survey"}
                    </button>


                </div>
            )}

            <div className="mainpage-blurb-div">
            <p className="mainpage-blurb-text dm-mono-medium">After uploading some of your recent statements, we will direct you to a short questionnaire for us to better match you with a credit card that suits your needs.</p>
            </div>
        </div>
        </div>
    );
}
