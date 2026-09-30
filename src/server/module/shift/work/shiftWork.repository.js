import db from "../../../config/database.js";

export class ShiftWorkRepository {
    isShiftWorkOpen = async (code, client = db) => {
        const query = `sELECT shift_code 
                    from work_shift ws
                    where 
                          shift_code = $1
                          open_time >= date_trunc('day',NOW()) and 
                          close_time < date_trunc('day',NOW()) + INTERVAL '1 day';

                    `;
        const { rows } = await db.query(query, [code]);
        return rows.length > 0;
    }
}