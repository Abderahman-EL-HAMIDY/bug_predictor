import pandas as pd
from glob import glob

# List of your dataset files
files = [
    "data/cm1.csv",
    "data/jm1.csv",
    "data/kc1.csv",
    "data/kc2.csv",
    "data/pc1.csv",
]

# Load one file to get the correct column order
ref_df = pd.read_csv(files[0])
correct_columns = ref_df.columns.tolist()

all_dfs = []

for f in files:
    print(f"Loading:", f)
    df = pd.read_csv(f)

    # Ensure same column order for all datasets
    df = df[correct_columns]

    # Convert 'defects' to 0/1 for ML use
    df["defects"] = df["defects"].astype(str).map({"False": 0, "True": 1})

    all_dfs.append(df)

# Concatenate all datasets vertically
merged = pd.concat(all_dfs, axis=0, ignore_index=True)

# Shuffle rows (important for ML training)
merged = merged.sample(frac=1, random_state=42).reset_index(drop=True)

# Save combined dataset
merged.to_csv("data/promise.csv", index=False)

print("DONE. Combined dataset shape:", merged.shape)
