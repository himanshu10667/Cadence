import React, { useEffect, useRef, useState } from "react";
import {
    Excalidraw,
    CaptureUpdateAction,
    reconcileElements
} from "@excalidraw/excalidraw";
import { X, Maximize2, Minimize2 } from "lucide-react";
import "@excalidraw/excalidraw/index.css";
import styles from "./WhiteboardPanel.module.css";

// Compare scene versions rather than serializing the entire element data.
// This lets us recognize a remote update echoed through Excalidraw's onChange.
function getSceneSignature(elements = []) {
    return JSON.stringify(
        elements
            .map(element => ({
                id: element.id,
                version: element.version,
                versionNonce: element.versionNonce,
                isDeleted: element.isDeleted
            }))
            .sort((a, b) => a.id.localeCompare(b.id))
    );
}

export default function WhiteboardPanel({
    open,
    onClose,
    onSceneChange,
    initialData = null,
    editors = [],
    onApiReady
}) {
    const [expanded, setExpanded] = useState(false);
    const [apiReady, setApiReady] = useState(false);

    const apiRef = useRef(null);
    const lastRemoteSignatureRef = useRef(null);
    const onSceneChangeRef = useRef(onSceneChange);
    const onApiReadyRef = useRef(onApiReady);

    // Keep callbacks current without recreating the Excalidraw instance.
    useEffect(() => {
        onSceneChangeRef.current = onSceneChange;
    }, [onSceneChange]);

    useEffect(() => {
        onApiReadyRef.current = onApiReady;
    }, [onApiReady]);

    // Apply incoming room scenes to the existing editor.
    useEffect(() => {
        const api = apiRef.current;
        if (!api || !initialData || !Array.isArray(initialData.elements)) {
            return;
        }

        const localElements = api.getSceneElementsIncludingDeleted();
        const remoteElements = initialData.elements;

        const reconciledElements = reconcileElements(
            localElements,
            remoteElements,
            api.getAppState()
        );

        const remoteSignature = getSceneSignature(reconciledElements);
        const localSignature = getSceneSignature(localElements);

        // No scene change: still allow incoming image files to be added.
        if (remoteSignature !== localSignature) {
            lastRemoteSignatureRef.current = remoteSignature;

            api.updateScene({
                elements: reconciledElements,
                captureUpdate: CaptureUpdateAction.NEVER
            });
        }

        // Excalidraw stores image data separately from scene elements.
        const remoteFiles = initialData.files || {};
        const filesToAdd = Object.values(remoteFiles);

        if (filesToAdd.length > 0) {
            api.addFiles(filesToAdd);
        }
    }, [initialData, apiReady]);

    const handleApiReady = api => {
        apiRef.current = api;
        setApiReady(true);
        onApiReadyRef.current?.(api);
    };

    const handleChange = (elements, appState, files) => {
        const signature = getSceneSignature(elements);

        // A scene we just applied from another participant must not be
        // broadcast back as though it were a new local edit.
        if (signature === lastRemoteSignatureRef.current) {
            lastRemoteSignatureRef.current = null;
            return;
        }

        onSceneChangeRef.current?.({
            elements,
            appState,
            files
        });
    };

    return (
        <section
            className={[
                styles.panel,
                open ? styles.visible : "",
                expanded ? styles.expanded : ""
            ].join(" ")}
            aria-hidden={!open}
        >
            <header className={styles.header}>
                <div>
                    <h2>Collaborative whiteboard</h2>
                    <span>Ideas take shape here.</span>

                    {editors.length > 0 && (
                        <span
                            style={{
                                display: "block",
                                marginTop: "6px",
                                color: "#fbbf24"
                            }}
                            aria-live="polite"
                        >
                            <span aria-hidden="true">● </span>
                            {editors.map(editor => editor.name).filter(Boolean).join(", ")}
                            {editors.length === 1 ? " is editing" : " are editing"}
                        </span>
                    )}
                </div>

                <div className={styles.actions}>
                    <button
                        type="button"
                        onClick={() => setExpanded(value => !value)}
                        aria-label={expanded ? "Restore whiteboard" : "Expand whiteboard"}
                        title={expanded ? "Restore" : "Expand"}
                    >
                        {expanded
                            ? <Minimize2 size={18} />
                            : <Maximize2 size={18} />}
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close whiteboard"
                        title="Close"
                    >
                        <X size={19} />
                    </button>
                </div>
            </header>

            <div className={styles.editor}>
                <Excalidraw
                    theme="dark"
                    isCollaborating={true}
                    initialData={initialData || {
                        elements: [],
                        appState: { theme: "dark" },
                        files: {}
                    }}
                    excalidrawAPI={handleApiReady}
                    onChange={handleChange}
                />
            </div>
        </section>
    );
}
