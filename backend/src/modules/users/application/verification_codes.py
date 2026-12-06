import secrets


def generate_verification_code(length: int = 8) -> str:
    # Generate a random zero-padded numeric verification code of the specified length
    return f"{secrets.randbelow(10**length):0{length}d}"
