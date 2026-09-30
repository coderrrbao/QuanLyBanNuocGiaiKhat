import { ShiftWorkRepository } from "./shiftWork.repository.js";

export class ShiftworkService {
    #shiftWorkRepository
    constructor(shiftWorkRepository = new ShiftWorkRepository()) {
        this.#shiftWorkRepository = shiftWorkRepository;
    }
    isShiftworkOpen = async (code) => {
        const result = this.#shiftWorkRepository.isShiftWorkOpen(code);
        return result;
    }
}