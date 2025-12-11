// utils/ModalGuard.ts

class ModalGuard {
    private static instance: ModalGuard;
    private isModalOpen: boolean = false;
    private isAnimating: boolean = false;

    private constructor() { }

    public static getInstance(): ModalGuard {
        if (!ModalGuard.instance) {
            ModalGuard.instance = new ModalGuard();
        }
        return ModalGuard.instance;
    }

    public canOpen(): boolean {
        return !this.isModalOpen && !this.isAnimating;
    }

    public setOpen() {
        this.isModalOpen = true;
        this.isAnimating = false;
    }

    public startClosing() {
        this.isAnimating = true;
    }

    public setClosed() {
        this.isModalOpen = false;
        // Keep animating flag for a bit longer
        setTimeout(() => {
            this.isAnimating = false;
        }, 300); // Match your animation duration
    }

    public forceReset() {
        this.isModalOpen = false;
        this.isAnimating = false;
    }
}

export default ModalGuard.getInstance();