import { Injectable } from "@angular/core";
import { EditorSettingsService } from "../editor-options/editor-options.service";

@Injectable({
  providedIn: "root",
})
export class FileSystemService {
  public readonly enabled: boolean;
  public currentFile?: FileSystemFileHandle;

  constructor(private _editorSettings: EditorSettingsService) {
    this.enabled =
      "showOpenFilePicker" in window &&
      typeof window.showOpenFilePicker === "function";
  }

  /**
   * Open a file on the client's file system.
   * @param fileHandle A handle to the file to open. If not given, the user will be asked to select one.
   * @returns The file content
   */
  public async openFile(fileHandle?: FileSystemFileHandle): Promise<string> {
    if (!this.enabled)
      throw new Error("File System API is not supported in this browser.");
    if (!fileHandle) {
      [fileHandle] = await window.showOpenFilePicker({
        types: [
          {
            accept: { "text/markdown": ".md" },
            description: "Fichier Markdown",
          },
          { accept: { "text/plain": ".txt" }, description: "Fichier texte" },
        ],
      });
    }

    this.currentFile = fileHandle;
    return this.currentFile.getFile().then((f) => f.text());
  }

  /**
   * Write content to the opened file.
   * When no file is opened, requests the browser to download a new file with the content
   * @param newContent
   */
  public async saveFile(newContent: string): Promise<void> {
    if (this.enabled && this.currentFile) {
      const writable = await this.currentFile.createWritable();
      await writable.write(newContent);
      await writable.close();
    } else {
      await this.triggerDownload(newContent);
    }
  }

  public async triggerDownload(data: string): Promise<void> {
    var a = document.createElement("a");
    a.href = window.URL.createObjectURL(
      new Blob([data], { type: "text/markdown" }),
    );
    a.download = `markdown-editor-${Date.now()}.md`;
    a.click();
  }

  public closeFile(): void {
    delete this.currentFile;
  }
}

declare global {
  interface LaunchParams {
    readonly files?: FileSystemFileHandle[];
    readonly targetURL: string;
  }
  interface LaunchQueue {
    setConsumer(callback: (launchParams: LaunchParams) => void): void;
  }
  interface Window {
    launchQueue: LaunchQueue;
  }
}
