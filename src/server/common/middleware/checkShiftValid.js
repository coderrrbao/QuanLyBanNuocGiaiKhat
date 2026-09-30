
export const checkShiftValid = (shiftService) => {
    return async (req, res, next) => {
        try {
            const { shiftCode } = req.info;
            const isShiftCurrent = await shiftService.isShiftWorkOpen(shiftCode);
            if (isShiftCurrent) next();
        } catch (error) {
            next(error);
        }
    }
}