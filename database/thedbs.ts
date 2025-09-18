import * as mysql from "mysql2/promise";
import * as interfaces from "../interfaces/allinterfaces";
import { randomUUID } from "crypto";

export class theDatabase {
    constructor(){
        this.setup();
    }

    get getid(): string {
        return "TRUMP-" + randomUUID();
    }

    async setup(){
        await this.connect().then(async (sql) => {
            await sql.execute("CREATE TABLE IF NOT EXISTS users (id BIGINT PRIMARY KEY, country TEXT, joined_at BIGINT, has_country INTEGER, has_joined_united INTEGER, united_hash TEXT, equipments TEXT)").then(async () => {
                await sql.execute("CREATE TABLE IF NOT EXISTS uniteds (name TEXT, hash TEXT, country_owner TEXT, other_countries TEXT, equipments TEXT, weapons TEXT, in_fight INTEGER, fight_with TEXT, created_at BIGINT)");
            })
        })
    }

    async connect(){
        try {
            return await mysql.createConnection({
                host: "127.0.0.1",
                user: "root",
                password: "rootisme&From4646",
                database: "trump"
            })
        } catch (e){
            console.error(`[trump] error:`, e);
            throw !(e instanceof Error) ? new Error(e) : e;
        }
    }

    async getUniteds(callback: (uniteds: interfaces.United[]) => void){
        await this.connect().then(async (sql) => {
            let theQ = await sql.execute("SELECT * FROM uniteds");
            let theUniteds: interfaces.United[] = [];
            for (let united of theQ[0] as interfaces.United[]){
                await this.getUnitedByHash(united.fight_with, async (in_fight_united) => {
                    united.country_owner = JSON.parse(united.country_owner as any);
                    united.other_countries = JSON.parse(united.other_countries as any);
                    united.equipments = JSON.parse(united.equipments as any);
                    united.weapons = JSON.parse(united.weapons as any);
                    united.in_fight = united.in_fight == 0 ? false : true;
                    united.fight_with_united = in_fight_united ?? undefined;
                    theUniteds.push(united);
                })
            }

            await sql.end();
            return callback(theUniteds);
        })
    }

    async getUnitedByHash(hash: string, callback: (united: interfaces.United | null) => void){
        await this.getUniteds(async (uniteds) => {
            for (let united of uniteds){
                if (united.hash == hash){
                    return callback(united);
                }
            }

            return callback(null);

        })
    }

    async getUsers(callback: (users: interfaces.User[]) => void){
        await this.connect().then(async (sql) => {
            let theQ = await sql.execute("SELECT * FROM users");
            let theUsers: interfaces.User[] = [];
            for (let user of theQ[0] as interfaces.User[]){
                await this.getUnitedByHash(user.united_hash, async (united) => {
                    user.country = JSON.parse(user.country as any);
                    user.equipments = JSON.parse(user.equipments as any);
                    user.has_country = user.has_country == 0 ? false : true;
                    user.has_joined_united = user.has_joined_united == 0 ? false : true;
                    if (united){
                        user.united = united;
                    } else {
                        user.united = undefined;
                    }
                    theUsers.push(user);
                })
            }

            await sql.end();
            return callback(theUsers);

        })
    }

    async getUserById(id: number, callback: (user: interfaces.User | null) => void){
        await this.getUsers(async (users) => {
            for (let user of users){
                if (user.id == id){
                    return callback(user);
                }
            }

            return callback(null);

        })
    }

    async addUser(id: number, callback: (data: any) => void){
        await this.getUserById(id, async (user) => {
            if (user !== null){return callback({ status: false });} // user exists

            await this.connect().then(async (sql) => {
                await sql.execute("INSERT INTO users (id, country, has_country, has_joined_united, united_hash, equipments) VALUES (?, ?, ?, ?, ?, ?)", [id, "{}", 0, 0, "", JSON.stringify({ iron: 0, oil: 0, dollar: 0 })]).then(async () => {
                    await sql.end();
                    return callback({ status: true });
                })
            })

        })
    }

    async createUnited(id: number, cname: string, callback: (data: any) => void){
        await this.getUserById(id, async (user) => {
            if (user == null){
                return callback({ status: false, message: "کاربر ربات را استارت نکرده است" });
            }

            if (user.has_country){
                return callback({ status: false, message: "کاربر کشوری ندارد, برای ساخت کشور از پنل استفاده کنید" });
            }

            if (user.has_joined_united){
                return callback({ status: false, message: "کاربر عضو یک اتحادیه است, برای خروج از اتحادیه از پنل استفاده کنید" });
            }

            await this.connect().then(async (sql) => {
                await sql.execute("INSERT INTO uniteds (name, hash, country_owner, other_countries, equipments, weapons, in_fight, fight_with, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [
                    cname,
                    this.getid,
                    JSON.stringify(user.country),
                    "[]",
                    JSON.stringify({ iron: 0, oil: 0, dollar: 0 }),
                    JSON.stringify({ rockets: [], airjets: [] }),
                    0,
                    "",
                    Date.now()
                ]).then(async () => {
                    await sql.end();
                    return callback({ status: true });
                })
            })
        })
    }

    async leaveUnited(id: number, callback: (data: any) => void){
        await this.getUserById(id, async (user) => {
            if (user == null){
                return callback({ status: false, message: "کاربر در ربات ثبت نام نکرده است" });
            }

            if (user.united_hash == ""){
                return callback({ status: false, message: "اتحادیه ای برای این کاربر ثبت نشده است" });
            }

            await this.getUnitedByHash(user.united_hash, async (united) => {
                if (united == null){
                    return callback({ status: false, message: "اتحادیه وجود ندارد" });
                }

                if (united.country_owner.owner == user.id){
                    return callback({ status: false, message: "مالک اتحادیه حق خروج از اتحادیه ای که مالک آن است را ندارد, برای اینکار ابتدا مالکیت را به فرد دیگری در اتحادیه ی خود واگذار کنید و سپس خارج شوید" });
                }

                for (let cnt of united.other_countries){
                    if (cnt.owner == id){
                        united.other_countries.splice(
                            united.other_countries.indexOf(cnt),
                            1
                        )
                    }
                }

                await this.connect().then(async (sql) => {
                    await sql.execute("UPDATE uniteds SET other_countries WHERE hash = ?", [JSON.stringify(united.other_countries), united.hash]).then(async () => {
                        return callback({ status: true });
                    })
                })
            })
        })
    }

    async deleteUnited(id: number, callback: (data: any) => void){
        await this.getUserById(id, async (user) => {
            if (user == null){
                return callback({ status: false, message: "کاربر در ربات ثبت نام نکرده است" });
            }

            if (user.united_hash == ""){
                return callback({ status: false, message: "اتحادیه ای برای این کاربر ثبت نشده است" });
            }

            await this.connect().then(async (sql) => {
                await sql.execute("DELETE FROM uniteds WHERE hash = ?", [user.united_hash]).then(async () => {
                    await sql.execute("UPDATE users SET united_hash = ?, has_joined_united = ? WHERE id = ?", ["", 0, user.id]).then(async () => {
                        await this.getUnitedByHash(user.united_hash, async (united) => {
                            if (united == null){
                                await sql.end();
                                return callback({ status: true });
                            } else {
                                for (let cnt of united.other_countries){
                                    await sql.execute("UPDATE users SET united_hash = ?, has_joined_united = ? WHERE id = ?", ["", 0, cnt.owner])
                                }
                                await sql.end();
                                return callback({ status: true });
                            }
                        })
                    })
                })
            })

        })
    }

    async deleteCountry(id: number, callback: (data: any) => void){
        await this.getUserById(id, async (user) => {
            if (user == null){
                return callback({ status: false, message: "کاربر در ربات ثبت نام نکرده است" });
            }

            if (user.has_country == false){
                return callback({ status: false, message: "کشوری ای برای این کاربر ثبت نشده است" });
            }

            await this.connect().then(async (sql) => {
                await sql.execute("UPDATE users SET country = ?, has_country = ?, equipments = ? WHERE id = ?", ["{}", 0, JSON.stringify({ iron: 0, oil: 0, dollar: 0 }), user.id]).then(async () => {
                    if (user.has_joined_united){
                        await this.getUnitedByHash(user.united_hash, async (united) => {
                            if (united == null){
                                await sql.end();
                                return callback({ status: true });
                            }

                            if (united.country_owner.owner == id){
                                await this.deleteUnited(user.id, async (dt) => {
                                    await sql.end();
                                    return callback({ status: true });
                                })
                            } else {
                                await this.leaveUnited(id, async (data) => {
                                    await sql.end();
                                    return callback({ status: true });
                                })
                            }
                        })
                    } else {
                        await sql.end();
                        return callback({ status: true });
                    }
                })
            })

        })
    }

    async transform(
        from: "country" | "united", to: "country" | "united",
        from_id: number | string, to_id: number | string,
        type: "oil" | "iron" | "dollar", amount: number, callback: (data: any) => void
    ){
        if (from == "country"){
            if (to == "country"){
                await this.getUserById(from_id as number, async (from_user) => {
                    if (from_user == null){
                        return callback({ status: false, message: "کاربر ارسال کننده ثبت نام نکرده است" });
                    }

                    if (from_user.has_country == false){
                        return callback({ status: false, message: "کاربر ارسال کننده کشور ثبت نکرده است" });
                    }

                    await this.getUserById(to_id as number, async (to_user) => {
                        if (to_user == null){
                            return callback({ status: false, message: "کاربر دریافت کننده ثبت نام نکرده است" });
                        }

                        if (to_user.has_country == false){
                            return callback({ status: false, message: "کاربر دریافت کننده کشور ثبت نکرده است" });
                        }

                        switch (type){
                            case "dollar":
                                if (from_user.equipments.dollar < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال دلار را ندارد" });
                                }

                                from_user.equipments.dollar -= amount;
                                to_user.equipments.dollar += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "iron":
                                if (from_user.equipments.iron < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال آهن را ندارد" });
                                }

                                from_user.equipments.iron -= amount;
                                to_user.equipments.iron += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "oil":
                                if (from_user.equipments.oil < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال نفت را ندارد" });
                                }

                                from_user.equipments.oil -= amount;
                                to_user.equipments.oil += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                        }
                    })
                })
            } else if (to == "united"){
                await this.getUserById(from_id as number, async (from_user) => {
                    if (from_user == null){
                        return callback({ status: false, message: "کاربر ارسال کننده ثبت نام نکرده است" });
                    }

                    if (from_user.has_country == false){
                        return callback({ status: false, message: "کاربر ارسال کننده کشور ثبت نکرده است" });
                    }

                    await this.getUnitedByHash(to_id as string, async (to_united) => {
                        if (to_united == null){
                            return callback({ status: false, message: "اتحادیه وجود ندارد" });
                        }

                        if (to_united.country_owner.owner != from_id){
                            if (!to_united.other_countries.includes(from_user.country)){
                                return callback({ status: false, message: "شما در اتحادیه حاضر نیستید" });
                            }
                        }

                        switch (type){
                            case "dollar":
                                if (from_user.equipments.dollar < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال دلار را ندارد" });
                                }

                                from_user.equipments.dollar -= amount;
                                to_united.equipments.dollar += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "iron":
                                if (from_user.equipments.iron < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال آهن را ندارد" });
                                }

                                from_user.equipments.iron -= amount;
                                to_united.equipments.iron += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "oil":
                                if (from_user.equipments.oil < amount){
                                    return callback({ status: false, message: "کاربر ارسال کننده موجودی کافی برای ارسال نفت را ندارد" });
                                }

                                from_user.equipments.oil -= amount;
                                to_united.equipments.oil += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(from_user.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                        }
                    })
                })
            }
        } else if (from == "united"){
            if (to == "country"){
                await this.getUnitedByHash(from_id as string, async (from_united) => {
                    if (from_united == null){
                        return callback({ status: false, message: "اتحادیه ای وجود ندارد" });
                    }

                    await this.getUserById(to_id as number, async (to_user) => {
                        if (to_user == null){
                            return callback({ status: false, message: "کاربر دریافت کننده ثبت نام نکرده است" });
                        }

                        if (from_united.country_owner.owner != from_id){
                            //if (!from_united.other_countries.includes(to_user.country)){
                                return callback({ status: false, message: "شما در اتحادیه مالک نیستید" });
                            //}
                        }

                        switch (type){
                            case "dollar":
                                if (from_united.equipments.dollar < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال دلار را ندارد" });
                                }

                                from_united.equipments.dollar -= amount;
                                to_user.equipments.dollar += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "iron":
                                if (from_united.equipments.iron < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال آهن را ندارد" });
                                }

                                from_united.equipments.iron -= amount;
                                to_user.equipments.iron += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "oil":
                                if (from_united.equipments.oil < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال نفت را ندارد" });
                                }

                                from_united.equipments.oil -= amount;
                                to_user.equipments.oil += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE users SET equipments = ? WHERE id = ?", [JSON.stringify(to_user.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                        }
                    })
                })
            } else if (to == "united"){
                await this.getUnitedByHash(from_id as string, async (from_united) => {
                    if (from_united == null){
                        return callback({ status: false, message: "اتحادیه ای وجود ندارد" });
                    }

                    await this.getUnitedByHash(to_id as string, async (to_united) => {
                        if (to_united == null){
                            return callback({ status: false, message: "اتحادیه دریافت کننده وجود ندارد" });
                        }

                        if (from_united.country_owner.owner != from_id){
                            //if (!from_united.other_countries.includes(to_united.country)){
                                return callback({ status: false, message: "شما در اتحادیه مالک نیستید" });
                            //}
                        }

                        switch (type){
                            case "dollar":
                                if (from_united.equipments.dollar < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال دلار را ندارد" });
                                }

                                from_united.equipments.dollar -= amount;
                                to_united.equipments.dollar += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "iron":
                                if (from_united.equipments.iron < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال آهن را ندارد" });
                                }

                                from_united.equipments.iron -= amount;
                                to_united.equipments.iron += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                            
                            case "oil":
                                if (from_united.equipments.oil < amount){
                                    return callback({ status: false, message: "اتحادیه ارسال کننده موجودی کافی برای ارسال نفت را ندارد" });
                                }

                                from_united.equipments.oil -= amount;
                                to_united.equipments.oil += amount;

                                await this.connect().then(async (sql) => {
                                    await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(from_united.equipments), from_id]).then(async () => {
                                        await sql.execute("UPDATE uniteds SET equipments = ? WHERE hash = ?", [JSON.stringify(to_united.equipments), to_id]).then(async () => {
                                            await sql.end();
                                            return callback({ status: true });
                                        })
                                    })
                                })

                                break;
                        }
                    })
                })
            }
        }
    }
}
