type rocketType = "hydra" | "dagr" | "zuni" | "ffar" | "locat";
type airjetType = "b-2" | "f-15" | "B-1B" | "E-3" | "RC-135S";

export interface Equipment {
    dollar: number;
    oil: number;
    iron: number;
}

export interface Rocket {
    type: rocketType;
    amount: number;
}

export interface Airjet {
    type: airjetType;
    amount: number;
}

export interface Weapon {
    rockets: Rocket[];
    airjets: Airjet[];
}

export interface Country {
    name: string;
    owner: number;
}

export interface United {
    name: string;
    hash: string;
    country_owner: Country;
    other_countries: Country[];
    equipments: Equipment;
    weapons: Weapon;
    in_fight: boolean | number;
    fight_with: string;
    fight_with_united?: United;
    created_at: number;
}

export interface User {
    id: number;
    joined_at: number;
    country: Country;
    has_country: boolean | number;
    has_joined_united: boolean | number;
    united_hash: string;
    united?: United;
    equipments: Equipment;
}
