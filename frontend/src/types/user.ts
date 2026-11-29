import { Role } from './common';

export interface UserResult {
    id: number;
    username: string;
    role: Role;
}
export interface CreateUserCommand {
    username: string;
    password: string;
    role: Role;
}
export interface UpdateRoleCommand {
    role: Role;
}
export interface ChangePasswordCommand {
    newPassword: string;
}
